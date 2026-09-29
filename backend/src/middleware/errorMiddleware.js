const mongoose = require('mongoose');

const publicError = (res, status, code, message, details, requestId) => res.status(status).json({
  success: false,
  error: {
    code,
    message,
    ...(details !== undefined ? { details } : {}),
    ...(requestId ? { requestId } : {}),
  },
  // Kept for compatibility with older frontend services during migration.
  message,
});

const notFound = (req, res) => publicError(
  res,
  404,
  'ROUTE_NOT_FOUND',
  'API route not found.',
  undefined,
  req.requestId
);

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const requestId = req.requestId;
  const log = {
    level: 'error',
    event: 'api_error',
    requestId,
    method: req.method,
    path: req.originalUrl?.split('?')[0] || req.path,
    statusCode: error?.statusCode || error?.status || 500,
    code: error?.code || error?.name || 'INTERNAL_ERROR',
    message: error?.message || 'Unknown error',
    userId: req.user?._id ? String(req.user._id) : undefined,
    role: req.user?.role || undefined,
  };
  console.error(JSON.stringify(log));

  if (error?.name === 'ValidationError' && error instanceof mongoose.Error.ValidationError) {
    const details = Object.entries(error.errors || {}).map(([field, issue]) => ({ field, message: issue.message }));
    return publicError(res, 400, 'VALIDATION_ERROR', 'Request data failed validation.', details, requestId);
  }

  if (error?.name === 'CastError') {
    return publicError(res, 400, 'INVALID_IDENTIFIER', 'Invalid identifier or field value.', { field: error.path }, requestId);
  }

  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || 'field';
    return publicError(res, 409, 'DUPLICATE_RESOURCE', `${field} already exists.`, { field }, requestId);
  }

  if (error?.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Uploaded file exceeds the configured size limit.'
      : 'Evidence upload failed validation.';
    return publicError(res, 413, 'UPLOAD_LIMIT', message, undefined, requestId);
  }

  const status = Number(error?.statusCode || error?.status || 500);
  if (status >= 400 && status < 500) {
    return publicError(
      res,
      status,
      String(error?.code || 'REQUEST_ERROR'),
      error?.message || 'Request could not be processed.',
      error?.details,
      requestId
    );
  }

  return publicError(
    res,
    500,
    'INTERNAL_ERROR',
    'Internal server error.',
    undefined,
    requestId
  );
};

module.exports = { notFound, errorHandler };
