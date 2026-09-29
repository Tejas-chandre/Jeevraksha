const mongoose = require('mongoose');
const { writeAudit } = require('../services/integrationService');

const getBucket = () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    const error = new Error('MongoDB is not connected.');
    error.statusCode = 503;
    throw error;
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'evidence' });
};

const upload = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Please select a profile image.' });
    const bucket = getBucket();
    const oldId = req.user.profile?.profilePhotoFileId;
    const file = await new Promise((resolve, reject) => {
      const stream = bucket.openUploadStream(`profile-${req.user._id}-${Date.now()}-${req.file.originalname}`, {
        contentType: req.file.mimetype,
        metadata: {
          owner: req.user._id,
          role: req.user.role,
          evidenceType: 'profile_photo',
          originalName: req.file.originalname,
        },
      });
      stream.once('error', reject);
      stream.once('finish', async () => {
        try { resolve((await bucket.find({ _id: stream.id }).toArray())[0]); } catch (error) { reject(error); }
      });
      stream.end(req.file.buffer);
    });
    req.user.profile = {
      ...(req.user.profile || {}),
      profilePhotoFileId: String(file._id),
      profilePhotoMimeType: req.file.mimetype,
      profilePhotoUpdatedAt: new Date().toISOString(),
    };
    await req.user.save();
    if (oldId && mongoose.isValidObjectId(oldId) && oldId !== String(file._id)) {
      const [old] = await bucket.find({ _id: new mongoose.Types.ObjectId(oldId), 'metadata.owner': { $in: [req.user._id, String(req.user._id)] }, 'metadata.evidenceType': 'profile_photo' }).toArray();
      if (old) await bucket.delete(old._id).catch(() => {});
    }
    await writeAudit(req.user, 'PROFILE_PHOTO_UPDATED', { fileId: String(file._id), size: file.length }, 'Profile');
    return res.status(201).json({ success: true, message: 'Profile photo updated.', data: { fileId: String(file._id), mimeType: req.file.mimetype, updatedAt: req.user.profile.profilePhotoUpdatedAt } });
  } catch (error) { next(error); }
};

const get = async (req, res, next) => {
  try {
    const fileId = req.user.profile?.profilePhotoFileId;
    if (!fileId || !mongoose.isValidObjectId(fileId)) return res.status(404).json({ success: false, message: 'Profile photo not found.' });
    const bucket = getBucket();
    const [file] = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId), 'metadata.owner': { $in: [req.user._id, String(req.user._id)] }, 'metadata.evidenceType': 'profile_photo' }).toArray();
    if (!file) return res.status(404).json({ success: false, message: 'Profile photo not found.' });
    res.set('Content-Type', file.contentType || 'image/jpeg');
    res.set('Content-Length', String(file.length));
    res.set('Cache-Control', 'private, max-age=300');
    bucket.openDownloadStream(file._id).on('error', next).pipe(res);
  } catch (error) { next(error); }
};

const remove = async (req, res, next) => {
  try {
    const fileId = req.user.profile?.profilePhotoFileId;
    if (fileId && mongoose.isValidObjectId(fileId)) {
      const bucket = getBucket();
      const [file] = await bucket.find({ _id: new mongoose.Types.ObjectId(fileId), 'metadata.owner': { $in: [req.user._id, String(req.user._id)] }, 'metadata.evidenceType': 'profile_photo' }).toArray();
      if (file) await bucket.delete(file._id);
    }
    req.user.profile = { ...(req.user.profile || {}) };
    delete req.user.profile.profilePhotoFileId;
    delete req.user.profile.profilePhotoMimeType;
    delete req.user.profile.profilePhotoUpdatedAt;
    await req.user.save();
    await writeAudit(req.user, 'PROFILE_PHOTO_REMOVED', {}, 'Profile');
    return res.json({ success: true, message: 'Profile photo removed.' });
  } catch (error) { next(error); }
};

module.exports = { upload, get, remove };
