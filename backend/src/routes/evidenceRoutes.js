const express = require('express');
const multer = require('multer');
const mongoose = require('mongoose');
const { requireAuth } = require('../middleware/authMiddleware');
const RoleRecord = require('../models/RoleRecord');
const User = require('../models/User');
const Evidence = require('../models/Evidence');
const Case = require('../models/Case');
const { normalizeRole, ROLES } = require('../utils/roles');
const { writeAudit } = require('../services/integrationService');
const { findCaseRecord, canAccessCase } = require('../services/v2/caseService');
const { randomId } = require('../services/v2/domainUtils');

const router = express.Router();
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const MAX_FILES = 5;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    const allowed = file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/') ||
      file.mimetype.startsWith('audio/') || file.mimetype === 'application/pdf';
    if (!allowed) return cb(new Error('Only image, video, audio and PDF evidence files are allowed.'));
    cb(null, true);
  },
});

const clean = (value) => (value == null ? '' : String(value).trim());
const lower = (value) => clean(value).toLowerCase();

const getBucket = () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    const error = new Error('MongoDB is not connected.');
    error.statusCode = 503;
    throw error;
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'evidence' });
};

const sameLocation = (profile = {}, source = {}) => {
  const loc = source.location && typeof source.location === 'object' ? source.location : source;
  const checks = [
    ['state', loc.state],
    ['district', loc.district],
    ['taluka', loc.taluka || loc.block || loc.tehsil],
  ];
  for (const [field, candidate] of checks) {
    const scope = profile[field] || (field === 'taluka' ? profile.block || profile.tehsil : '');
    if (scope && lower(scope) !== lower(candidate)) return false;
  }
  return true;
};

const caseRecordFor = async (caseId) => {
  if (!caseId) return null;
  return RoleRecord.findOne({
    $or: [
      { collection: 'health_reports', 'data.caseId': caseId },
      { collection: 'mortality_reports', 'data.reportId': caseId },
    ],
  }).lean();
};

const caseAssignments = (record = {}) => {
  const d = record.data || {};
  return {
    vetId: clean(d.assignedVeterinarianId || d.assignedVetId || d.veterinarianId),
    paraId: clean(d.assignedParaveterinaryId || d.assignedParavetId || d.paraveterinaryId),
    escalated: Boolean(
      d.governmentEscalated || d.governmentEscalationRequired || d.outbreakSuspected ||
      d.notifiableDisease || lower(d.status) === 'escalated' || lower(d.riskLevel) === 'critical'
    ),
  };
};

const canAccessEvidence = async (file, user) => {
  const metadata = file.metadata || {};
  const ownerId = clean(metadata.owner);
  const userId = clean(user?._id);
  if (ownerId === userId) return true;

  // Profile photos are private account assets. They are served through the
  // dedicated authenticated profile-photo endpoint only.
  if (metadata.evidenceType === 'profile_photo') return false;

  const role = normalizeRole(user?.role);
  if (role === ROLES.SYSTEM) return true;

  const caseId = clean(metadata.caseId);
  if (caseId) {
    const canonicalCase = await findCaseRecord(caseId);
    if (canonicalCase) return canAccessCase(user, canonicalCase);
  }
  const record = await caseRecordFor(caseId);
  if (!record) return false;
  const links = caseAssignments(record);

  if (role === ROLES.VETERINARIAN) {
    if (links.vetId === userId) return true;
    const farmer = await User.findById(record.owner).select('profile').lean();
    const assigned = farmer?.profile?.assignedVeterinarianIds || farmer?.profile?.assignedVetIds || [];
    return assigned.map(String).includes(userId);
  }

  if (role === ROLES.PARAVETERINARY) {
    if (links.paraId === userId) return true;
    const farmer = await User.findById(record.owner).select('profile').lean();
    const assigned = farmer?.profile?.assignedParaveterinaryIds || farmer?.profile?.assignedParavetIds || farmer?.profile?.assignedParaVeterinaryIds || [];
    return assigned.map(String).includes(userId);
  }

  if (role === ROLES.LABORATORY) {
    const sampleQuery = {
      owner: user._id,
      collection: { $in: ['samples', 'lab_samples'] },
      'data.caseId': caseId,
    };
    if (metadata.sampleId) sampleQuery['data.sampleId'] = clean(metadata.sampleId);
    return Boolean(await RoleRecord.exists(sampleQuery));
  }

  if (role === ROLES.GOVERNMENT) {
    if (!links.escalated) return false;
    return sameLocation(user.profile || {}, record.data || {});
  }

  return false;
};

const professionalCanUpload = async (req, caseId) => {
  const role = normalizeRole(req.user?.role);
  if (role === ROLES.SYSTEM) return true;

  // Farmers may stage evidence before a Case exists, but once a canonical
  // Case ID is supplied object-level ownership must be enforced immediately.
  // This prevents a farmer from attaching files to another farmer's case by
  // guessing a JR identifier.
  if (role === ROLES.FARMER && !caseId) return true;
  if (!caseId) return false;

  const canonicalCase = await findCaseRecord(caseId);
  if (canonicalCase) return canAccessCase(req.user, canonicalCase);

  // Compatibility fallback is only for genuine legacy records. A canonical
  // looking ID that does not resolve must never become an evidence target.
  if (/^JR-\d{4}-\d{6}$/.test(caseId)) return false;
  const pseudoFile = { metadata: { owner: '', caseId, evidenceType: 'case_evidence' } };
  return canAccessEvidence(pseudoFile, req.user);
};

router.post('/upload', requireAuth, upload.array('files', MAX_FILES), async (req, res, next) => {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    if (!files.length) return res.status(400).json({ success: false, message: 'Please attach at least one image or video.' });

    const caseId = clean(req.body?.caseId);
    if (!(await professionalCanUpload(req, caseId))) {
      return res.status(403).json({ success: false, message: 'You are not authorized to upload evidence for this case.' });
    }

    const animalIds = clean(req.body?.animalIds).split(',').map((id) => id.trim()).filter(Boolean);
    const sampleId = clean(req.body?.sampleId);
    const canonicalCase = caseId ? await findCaseRecord(caseId) : null;
    const evidenceOwner = canonicalCase?.owner || req.user._id;
    const bucket = getBucket();
    const saved = [];

    for (const file of files) {
      const gridFile = await new Promise((resolve, reject) => {
        const stream = bucket.openUploadStream(file.originalname, {
          contentType: file.mimetype,
          metadata: {
            owner: String(req.user._id), role: req.user.role, caseId, sampleId, animalIds,
            evidenceType: 'case_evidence', originalName: file.originalname,
          },
        });
        stream.once('error', reject);
        stream.once('finish', async () => {
          try { resolve((await bucket.find({ _id: stream.id }).toArray())[0]); } catch (error) { reject(error); }
        });
        stream.end(file.buffer);
      });
      const type = file.mimetype.startsWith('image/') ? 'IMAGE'
        : file.mimetype.startsWith('video/') ? 'VIDEO'
          : file.mimetype.startsWith('audio/') ? 'AUDIO'
            : file.mimetype === 'application/pdf' ? 'DOCUMENT' : 'OTHER';
      const evidence = await Evidence.create({
        evidenceId: randomId('EVD'),
        gridFsFileId: gridFile._id,
        owner: evidenceOwner,
        uploader: req.user._id,
        uploaderRole: req.user.role,
        caseId,
        animalIds,
        type,
        mimeType: file.mimetype,
        originalName: file.originalname,
        size: file.size,
        metadata: { sampleId, evidenceType: 'case_evidence' },
      });
      if (canonicalCase) await Case.updateOne({ _id: canonicalCase._id }, { $addToSet: { evidenceIds: String(gridFile._id) } });
      saved.push({
        id: String(gridFile._id), fileId: String(gridFile._id), name: file.originalname,
        evidenceId: evidence.evidenceId,
        mimeType: file.mimetype, size: file.size, type: type.toLowerCase(),
        url: `/api/evidence/${gridFile._id}`,
      });
    }

    await writeAudit(req.user, 'EVIDENCE_UPLOADED', { caseId, sampleId, count: saved.length, fileIds: saved.map((item) => item.fileId) }, 'Evidence');
    return res.status(201).json({ success: true, message: 'Evidence uploaded successfully.', data: { items: saved } });
  } catch (error) { next(error); }
});

router.get('/:fileId', requireAuth, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.fileId)) return res.status(400).json({ success: false, message: 'Invalid evidence id.' });
    const bucket = getBucket();
    const [file] = await bucket.find({ _id: new mongoose.Types.ObjectId(req.params.fileId) }).toArray();
    if (!file) return res.status(404).json({ success: false, message: 'Evidence file not found.' });
    if (!(await canAccessEvidence(file, req.user))) return res.status(403).json({ success: false, message: 'You are not allowed to view this evidence.' });

    res.set('Content-Type', file.contentType || 'application/octet-stream');
    res.set('Content-Length', String(file.length));
    res.set('Content-Disposition', `inline; filename="${encodeURIComponent(file.filename)}"`);
    bucket.openDownloadStream(file._id).on('error', next).pipe(res);
  } catch (error) { next(error); }
});

router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ success: false, message: 'Each evidence file must be 25 MB or smaller.' });
    if (error.code === 'LIMIT_FILE_COUNT') return res.status(413).json({ success: false, message: 'You can upload a maximum of 5 evidence files.' });
  }
  if (error?.message === 'Only image, video, audio and PDF evidence files are allowed.') return res.status(400).json({ success: false, message: error.message });
  next(error);
});

module.exports = router;
