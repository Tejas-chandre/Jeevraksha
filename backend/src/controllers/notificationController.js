const mongoose = require('mongoose');
const RoleRecord = require('../models/RoleRecord');
const Notification = require('../models/Notification');

const toItem = (record) => ({
  id: record.notificationId,
  notificationId: record.notificationId,
  notificationKey: record.notificationKey,
  title: record.title,
  message: record.message,
  description: record.message,
  type: record.type,
  severity: record.severity,
  priority: record.severity,
  status: record.status === 'READ' ? 'Read' : 'Unread',
  caseId: record.caseId,
  sampleId: record.sampleId,
  relatedTo: record.entityId || record.caseId || record.sampleId,
  deliveryState: record.deliveryState,
  readAt: record.readAt,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

const list = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 200);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const filter = { recipient: req.user._id };
    if (req.query.status) {
      const status = String(req.query.status).trim().toUpperCase();
      if (!['READ', 'UNREAD'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Notification status must be READ or UNREAD.' });
      }
      filter.status = status;
    }
    const [records, total] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments(filter),
    ]);
    return res.json({ success: true, data: { items: records.map(toItem), count: records.length, total, page, limit, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
};

const findOwnedNotification = async (userId, notificationId) => {
  const id = String(notificationId || '').trim();
  if (!id) return null;
  const clauses = [{ notificationId: id }, { notificationKey: id }];
  if (mongoose.isValidObjectId(id)) clauses.unshift({ _id: id });
  return Notification.findOne({ recipient: userId, $or: clauses });
};

const mirrorReadState = async (notification) => {
  const now = notification.readAt || new Date();
  await RoleRecord.updateMany(
    {
      owner: notification.recipient,
      collection: 'alerts',
      $or: [
        { 'data.notificationId': notification.notificationId },
        ...(notification.notificationKey ? [{ 'data.notificationKey': notification.notificationKey }] : []),
      ],
    },
    { $set: { 'data.status': 'Read', 'data.readAt': now.toISOString(), 'data.updatedAt': new Date().toISOString() } }
  );
};

const markRead = async (req, res, next) => {
  try {
    const record = await findOwnedNotification(req.user._id, req.params.alertId);
    if (!record) return res.status(404).json({ success: false, message: 'Notification not found.' });
    record.status = 'READ';
    record.readAt = new Date();
    await record.save();
    await mirrorReadState(record);
    return res.json({ success: true, message: 'Notification marked as read.', data: { item: toItem(record) } });
  } catch (error) { next(error); }
};

const markAllRead = async (req, res, next) => {
  try {
    const now = new Date();
    const ids = await Notification.find({ recipient: req.user._id, status: { $ne: 'READ' } }).select('_id').lean();
    const result = await Notification.updateMany(
      { recipient: req.user._id, status: { $ne: 'READ' } },
      { $set: { status: 'READ', readAt: now } }
    );
    await RoleRecord.updateMany(
      { owner: req.user._id, collection: 'alerts', 'data.status': { $ne: 'Read' } },
      { $set: { 'data.status': 'Read', 'data.readAt': now.toISOString(), 'data.updatedAt': now.toISOString() } }
    );
    return res.json({ success: true, message: 'Notifications marked as read.', data: { modifiedCount: result.modifiedCount || ids.length } });
  } catch (error) { next(error); }
};

module.exports = { list, markRead, markAllRead };
