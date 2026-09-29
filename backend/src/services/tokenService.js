const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshSession = require('../models/RefreshSession');
const User = require('../models/User');
const { generateRefreshToken, sha256 } = require('../utils/security');

const ACCESS_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || '15m';
const REFRESH_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || '30d';

const parseDurationToMs = (value) => {
  const match = String(value).match(/^(\d+)([smhd])$/i);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return amount * multipliers[unit];
};

const createAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenType: 'access',
    },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES_IN }
  );
};

const createRefreshSession = async ({ user, req }) => {
  const rawToken = generateRefreshToken();
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + parseDurationToMs(REFRESH_EXPIRES_IN));
  const deviceId = req.headers['x-device-id'] || crypto.randomUUID();

  await RefreshSession.create({
    user: user._id,
    tokenHash,
    deviceId: String(deviceId),
    userAgent: req.get('user-agent') || '',
    ipAddress: req.ip || '',
    expiresAt,
  });

  return { rawToken, expiresAt, deviceId: String(deviceId) };
};

const rotateRefreshSession = async ({ rawToken, req }) => {
  const tokenHash = sha256(rawToken);
  const session = await RefreshSession.findOne({ tokenHash });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }

  const user = await User.findById(session.user);
  if (!user || user.status !== 'active') {
    session.revokedAt = new Date();
    await session.save();
    return null;
  }

  const newRawToken = generateRefreshToken();
  const newTokenHash = sha256(newRawToken);
  const newExpiresAt = new Date(Date.now() + parseDurationToMs(REFRESH_EXPIRES_IN));

  session.revokedAt = new Date();
  session.replacedByTokenHash = newTokenHash;
  await session.save();

  await RefreshSession.create({
    user: user._id,
    tokenHash: newTokenHash,
    deviceId: session.deviceId,
    userAgent: req.get('user-agent') || session.userAgent,
    ipAddress: req.ip || session.ipAddress,
    expiresAt: newExpiresAt,
  });

  return { user, rawToken: newRawToken, expiresAt: newExpiresAt, deviceId: session.deviceId };
};

const revokeRefreshToken = async (rawToken) => {
  if (!rawToken) return;
  await RefreshSession.findOneAndUpdate(
    { tokenHash: sha256(rawToken), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

const revokeAllUserSessions = async (userId) => {
  await RefreshSession.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
};

const setRefreshCookie = (res, rawToken, expiresAt) => {
  const secure = String(process.env.COOKIE_SECURE).toLowerCase() === 'true';
  const sameSite = process.env.COOKIE_SAME_SITE || 'lax';

  res.cookie('jeevraksha_refresh_token', rawToken, {
    httpOnly: true,
    secure,
    sameSite,
    expires: expiresAt,
    path: '/api/auth',
  });
};

const clearRefreshCookie = (res) => {
  const secure = String(process.env.COOKIE_SECURE).toLowerCase() === 'true';
  const sameSite = process.env.COOKIE_SAME_SITE || 'lax';

  res.clearCookie('jeevraksha_refresh_token', {
    httpOnly: true,
    secure,
    sameSite,
    path: '/api/auth',
  });
};

const publicUser = (user) => ({
  id: user._id,
  role: user.role,
  fullName: user.fullName,
  email: user.email || null,
  mobile: user.mobile,
  isMobileVerified: user.isMobileVerified,
  isEmailVerified: user.isEmailVerified,
  status: user.status,
  profile: user.profile || {},
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

module.exports = {
  createAccessToken,
  createRefreshSession,
  rotateRefreshSession,
  revokeRefreshToken,
  revokeAllUserSessions,
  setRefreshCookie,
  clearRefreshCookie,
  publicUser,
};
