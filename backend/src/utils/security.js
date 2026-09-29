const crypto = require('crypto');

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const generateRefreshToken = () => crypto.randomBytes(64).toString('hex');

const normalizeMobile = (value) => {
  const raw = String(value || '').trim().replace(/[\s()\-+]/g, '');
  const digits = raw.replace(/\D/g, '');

  if (digits.length === 12 && digits.startsWith('91')) {
    return `+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+91${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `+91${digits}`;
  }
  if (digits.length > 10) {
    return `+91${digits.slice(-10)}`;
  }

  const err = new Error('Mobile number must be a valid 10-digit Indian mobile number.');
  err.statusCode = 400;
  err.code = 'INVALID_MOBILE';
  throw err;
};

const normalizeEmail = (value) => {
  if (!value) return undefined;
  return String(value).trim().toLowerCase();
};

module.exports = {
  sha256,
  generateOtp,
  generateRefreshToken,
  normalizeMobile,
  normalizeEmail,
};
