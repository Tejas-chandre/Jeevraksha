const bcrypt = require('bcryptjs');
const OtpChallenge = require('../models/OtpChallenge');
const { generateOtp, normalizeMobile } = require('../utils/security');

const OTP_EXPIRES_MINUTES = Number(process.env.OTP_EXPIRES_MINUTES || 5);
const OTP_MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);

const OTP_RESEND_SECONDS = Number(
  process.env.NODE_ENV === 'production'
    ? (process.env.OTP_RESEND_SECONDS || 60)
    : 0
);
const DEMO_OTP_MODE = process.env.DEMO_OTP_MODE === 'true';
const sendOtp = async ({ mobile, purpose, registrationPayload = null, resetUserId = null }) => {
  const normalizedMobile = normalizeMobile(mobile);
  const now = new Date();

  const latest = await OtpChallenge.findOne({
    mobile: normalizedMobile,
    purpose,
    consumedAt: null,
  }).sort({ createdAt: -1 });

  if (latest && latest.resendAvailableAt > now) {
    const seconds = Math.ceil((latest.resendAvailableAt.getTime() - now.getTime()) / 1000);
    const error = new Error(`Please wait ${seconds} seconds before requesting another OTP.`);
    error.statusCode = 429;
    throw error;
  }

  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRES_MINUTES * 60 * 1000);
  const resendAvailableAt = new Date(now.getTime() + OTP_RESEND_SECONDS * 1000);

  await OtpChallenge.create({
    mobile: normalizedMobile,
    purpose,
    otpHash,
    maxAttempts: OTP_MAX_ATTEMPTS,
    expiresAt,
    resendAvailableAt,
    registrationPayload,
    resetUserId,
  });

  // Development OTP visibility:
  // In development, print the generated OTP in the backend terminal so the
  // local/demo login flow can be completed without an SMS provider.
  // Production never prints or returns the OTP.
  if (process.env.NODE_ENV !== 'production') {
    console.log('');
    console.log('============================================================');
    console.log('🔐 JEEVRAKSHA OTP GENERATED');
    console.log(`📱 Mobile: ${normalizedMobile}`);
    console.log(`🎯 Purpose: ${purpose}`);
    console.log(`🔑 OTP: ${otp}`);
    console.log(`⏱️ Valid for: ${OTP_EXPIRES_MINUTES} minutes`);
    console.log('⚠️ DEVELOPMENT ONLY — DO NOT USE THIS LOGGING IN PRODUCTION');
    console.log('============================================================');
    console.log('');
  } else {
    console.log(JSON.stringify({
      level: 'info',
      event: 'otp_challenge_created',
      purpose,
      expiresInMinutes: OTP_EXPIRES_MINUTES,
      deliveryMode: 'provider-required',
    }));
  }

 return {
  expiresAt,
  ...(DEMO_OTP_MODE ? { devOtp: otp, developmentOtp: otp } : {}),
};
};

const verifyOtp = async ({ mobile, purpose, otp }) => {
  const normalizedMobile = normalizeMobile(mobile);
  const digits = String(mobile || '').replace(/\D/g, '');
  const last10 = digits.slice(-10);
  const mobileVariants = Array.from(new Set([
    mobile,
    normalizedMobile,
    digits,
    last10,
    `+91${last10}`,
    `91${last10}`,
  ].filter(Boolean)));

  const purposeList = [purpose];
  if (['FARMER_LOGIN', 'DEALER_LOGIN', 'LOGIN'].includes(purpose)) {
    purposeList.push('LOGIN', 'FARMER_LOGIN', 'DEALER_LOGIN');
  }

  const challenge = await OtpChallenge.findOne({
    mobile: { $in: mobileVariants },
    purpose: { $in: Array.from(new Set(purposeList)) },
    consumedAt: null,
  }).sort({ createdAt: -1 });

  if (!challenge) {
    const error = new Error('OTP not found. Please request a new OTP.');
    error.statusCode = 400;
    throw error;
  }

  if (challenge.expiresAt <= new Date()) {
    const error = new Error('OTP has expired. Please request a new OTP.');
    error.statusCode = 400;
    throw error;
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    const error = new Error('Too many incorrect OTP attempts. Please request a new OTP.');
    error.statusCode = 429;
    throw error;
  }

  const valid = await bcrypt.compare(String(otp).trim(), challenge.otpHash);
  if (!valid) {
    challenge.attempts += 1;
    await challenge.save();
    const error = new Error('Invalid OTP.');
    error.statusCode = 400;
    throw error;
  }

  challenge.consumedAt = new Date();
  await challenge.save();
  return challenge;
};

module.exports = { sendOtp, verifyOtp };
