const mongoose = require('mongoose');

const getBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB is not connected.');
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'healthEvidence',
  });
};

const upload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No evidence file supplied.',
      });
    }

    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId();

    const uploadStream = bucket.openUploadStreamWithId(
      fileId,
      req.file.originalname,
      {
        contentType: req.file.mimetype,
        metadata: {
          owner: req.user._id.toString(),
          role: req.user.role,
          originalName: req.file.originalname,
          uploadedAt: new Date().toISOString(),
        },
      }
    );

    await new Promise((resolve, reject) => {
      uploadStream.on('finish', resolve);
      uploadStream.on('error', reject);
      uploadStream.end(req.file.buffer);
    });

    return res.status(201).json({
      success: true,
      message: 'Evidence uploaded successfully.',
      data: {
        fileId: fileId.toString(),
        name: req.file.originalname,
        type: req.file.mimetype.startsWith('image/') ? 'image' : 'video',
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/api/evidence/${fileId.toString()}`,
      },
    });
  } catch (error) {
    next(error);
  }
};

const download = async (req, res, next) => {
  try {
    const { fileId } = req.params;

    if (!mongoose.isValidObjectId(fileId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid evidence file id.',
      });
    }

    const bucket = getBucket();
    const files = await bucket.find({
      _id: new mongoose.Types.ObjectId(fileId),
      'metadata.owner': req.user._id.toString(),
    }).toArray();

    const file = files[0];
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'Evidence file not found.',
      });
    }

    res.setHeader('Content-Type', file.contentType || 'application/octet-stream');
    res.setHeader('Content-Length', file.length);
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${String(file.filename || 'evidence').replace(/"/g, '')}"`
    );

    const stream = bucket.openDownloadStream(file._id);
    stream.on('error', next);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const { fileId } = req.params;

    if (!mongoose.isValidObjectId(fileId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid evidence file id.',
      });
    }

    const bucket = getBucket();
    const objectId = new mongoose.Types.ObjectId(fileId);
    const files = await bucket.find({
      _id: objectId,
      'metadata.owner': req.user._id.toString(),
    }).toArray();

    if (!files[0]) {
      return res.status(404).json({
        success: false,
        message: 'Evidence file not found.',
      });
    }

    await bucket.delete(objectId);

    return res.status(200).json({
      success: true,
      message: 'Evidence file deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { upload, download, remove };
