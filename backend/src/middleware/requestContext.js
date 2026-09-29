const crypto = require('crypto');

const requestContext = (req, res, next) => {
  const incoming = String(req.get('X-Request-Id') || '').trim();
  const requestId = /^[A-Za-z0-9._:-]{8,128}$/.test(incoming)
    ? incoming
    : crypto.randomUUID();
  const startedAt = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const event = {
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      event: 'http_request',
      requestId,
      method: req.method,
      path: req.originalUrl?.split('?')[0] || req.path,
      status: res.statusCode,
      durationMs: Number(durationMs.toFixed(1)),
      userId: req.user?._id ? String(req.user._id) : undefined,
      role: req.user?.role || undefined,
    };
    console.log(JSON.stringify(event));
  });
  next();
};

module.exports = requestContext;
