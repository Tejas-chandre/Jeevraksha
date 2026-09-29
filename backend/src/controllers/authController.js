const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendOtp, verifyOtp } = require('../services/otpService');
const {
  createAccessToken,
  createRefreshSession,
  rotateRefreshSession,
  revokeRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  publicUser,
} = require('../services/tokenService');
const { failure, success } = require('../utils/apiResponse');
const {
  isValidRole,
  usesPasswordLogin,
  normalizeRole,
  ROLES,
} = require('../utils/roles');
const {
  normalizeEmail,
  normalizeMobile,
} = require('../utils/security');
const { writeAudit } = require('../services/integrationService');

const normalizeIndianMobile = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return '';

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
  return '';
};

const findUserByMobile = async (inputMobile) => {
  const raw = String(inputMobile || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  const last10 = digits.slice(-10);
  const variants = Array.from(new Set([
    raw,
    digits,
    last10,
    `+91${last10}`,
    `91${last10}`,
  ].filter(Boolean)));
  return User.findOne({ mobile: { $in: variants } });
};

const getRefreshToken = (req) =>
  req.cookies?.jeevraksha_refresh_token ||
  req.body?.refreshToken ||
  req.headers['x-refresh-token'] ||
  null;

const sanitizeProfile = (payload, roleInput) => {
  const role = normalizeRole(roleInput);
  const text = (key, fallback = '') => String(payload[key] ?? fallback ?? '').trim();
  const bool = (key, fallback = true) => payload[key] !== undefined ? Boolean(payload[key]) : Boolean(fallback);
  const common = {
    state: text('state'),
    district: text('district'),
    taluka: text('taluka', payload.tehsil ?? payload.block),
    block: text('block', payload.taluka ?? payload.tehsil),
    villageArea: text('villageArea', payload.village),
    address: text('address'),
    pincode: text('pincode', payload.pinCode),
    language: text('language', payload.preferredLanguage),
    preferredLanguage: text('preferredLanguage', payload.language),
    notificationsEmail: bool('notificationsEmail', true),
    notificationsSMS: bool('notificationsSMS', true),
    notificationsPush: bool('notificationsPush', true),
  };

  if (role === ROLES.FARMER) return {
    ...common,
    farmName: text('farmName'),
    village: text('village', payload.villageArea),
    livestockType: text('livestockType'),
    livestockInformation: text('livestockInformation'),
    languagePreferences: text('languagePreferences', payload.preferredLanguage || payload.language),
  };

  if (role === ROLES.PARAVETERINARY) return {
    ...common,
    employeeId: text('employeeId', payload.workerId),
    workerId: text('workerId', payload.employeeId),
    qualification: text('qualification'),
    specialization: text('specialization'),
    experience: text('experience'),
    registrationNumber: text('registrationNumber', payload.regNumber),
    joiningDate: text('joiningDate'),
    department: text('department', payload.departmentName),
    departmentName: text('departmentName', payload.department),
    assignedArea: text('assignedArea'),
    villagesCovered: text('villagesCovered'),
    supervisor: text('supervisor'),
    reportingLocation: text('reportingLocation'),
    emergencyContactName: text('emergencyContactName'),
    emergencyContactNumber: text('emergencyContactNumber'),
    additionalLanguages: text('additionalLanguages'),
    workingDays: text('workingDays'),
    workingHours: text('workingHours'),
  };

  if (role === ROLES.VETERINARIAN) return {
    ...common,
    regNumber: text('regNumber', payload.registrationNumber),
    registrationNumber: text('registrationNumber', payload.regNumber),
    qualification: text('qualification'),
    specialization: text('specialization'),
    hospitalClinic: text('hospitalClinic'),
    departmentName: text('departmentName', payload.department),
    department: text('department', payload.departmentName),
    availability: text('availability', 'Available'),
    title: text('title', 'Veterinarian'),
  };

  if (role === ROLES.LABORATORY) return {
    ...common,
    labName: text('labName', payload.laboratoryName),
    laboratoryName: text('laboratoryName', payload.labName),
    labId: text('labId', payload.laboratoryId),
    laboratoryId: text('laboratoryId', payload.labId),
    qualification: text('qualification'),
    designation: text('designation'),
    department: text('department', payload.departmentName),
    departmentName: text('departmentName', payload.department),
    location: text('location', payload.officeLocation),
  };

  if (role === ROLES.GOVERNMENT) return {
    ...common,
    authorityName: text('authorityName'),
    officerId: text('officerId'),
    designation: text('designation'),
    department: text('department', payload.departmentName),
    departmentName: text('departmentName', payload.department),
    officeLocation: text('officeLocation', payload.location),
  };

  if (role === ROLES.DEALER) return {
    ...common,
    dealerId: text('dealerId'),
    businessName: text('businessName', payload.shopName),
    businessAddress: text('businessAddress', payload.location),
    pinCode: text('pinCode', payload.pincode),
    dealerType: text('dealerType', 'Wholesale & Retail Procurement'),
  };

  return {
    ...common,
    systemAuthorityId: text('systemAuthorityId'),
    departmentName: text('departmentName', payload.department),
    department: text('department', payload.departmentName),
    designation: text('designation'),
    officeLocation: text('officeLocation', payload.location),
    securityContact: text('securityContact'),
  };
};

const validateRegistration = (payload) => {
  const role = normalizeRole(payload.role);

  if (!isValidRole(role)) {
    return 'Invalid registration role.';
  }

  if (!payload.fullName?.trim()) {
    return 'Full name is required.';
  }

  if (!payload.mobile) {
    return 'Mobile number is required.';
  }

  if (usesPasswordLogin(role)) {
    if (!payload.email) {
      return 'Email address is required for this role.';
    }

    if (!payload.password) {
      return 'Password is required for this role.';
    }

    if (String(payload.password).length < 8) {
      return 'Password must be at least 8 characters.';
    }
  }

  if (
    role === ROLES.PARAVETERINARY &&
    !payload.employeeId?.trim()
  ) {
    return 'Employee / Worker ID is required.';
  }

  if (
    role === ROLES.VETERINARIAN &&
    !payload.regNumber?.trim()
  ) {
    return 'Veterinary registration number is required.';
  }

  if (
    role === ROLES.LABORATORY &&
    (!payload.labName?.trim() ||
      !payload.labId?.trim())
  ) {
    return 'Laboratory name and ID are required.';
  }

  if (
    role === ROLES.GOVERNMENT &&
    (!payload.authorityName?.trim() ||
      !payload.officerId?.trim())
  ) {
    return 'Authority name and Officer ID are required.';
  }

  if (
    role === ROLES.SYSTEM &&
    !payload.systemAuthorityId?.trim()
  ) {
    return 'System Authority ID is required.';
  }

  if (
    role === ROLES.DEALER &&
    !payload.businessName?.trim()
  ) {
    return 'Business/Shop name is required for Dealer registration.';
  }

  return null;
};

const issueSession = async (
  req,
  res,
  user,
  message = 'Login successful.'
) => {
  const accessToken = createAccessToken(user);

  const refresh = await createRefreshSession({
    user,
    req,
  });

  setRefreshCookie(
    res,
    refresh.rawToken,
    refresh.expiresAt
  );

  user.lastLoginAt = new Date();
  await user.save();
  await writeAudit(user, 'LOGIN_SUCCESS', { ip: req.ip || '', deviceId: req.headers['x-device-id'] || '' }, 'Authentication');

  return success(res, 200, message, {
    accessToken,
    user: publicUser(user),
  });
};

const requestRegistrationOtp = async (
  req,
  res,
  next
) => {
  try {
    const payload = req.body || {};

    const validationError =
      validateRegistration(payload);

    if (validationError) {
      return failure(
        res,
        400,
        validationError
      );
    }

    const role = normalizeRole(payload.role);

    const mobile = normalizeMobile(
      payload.mobile
    );

    const email = normalizeEmail(
      payload.email
    );

    const existingMobile = await User.findOne({
      mobile,
    });

    if (existingMobile) {
      return failure(
        res,
        409,
        'An account with this mobile number already exists.'
      );
    }

    if (email) {
      const existingEmail =
        await User.findOne({ email });

      if (existingEmail) {
        return failure(
          res,
          409,
          'An account with this email address already exists.'
        );
      }
    }

    const passwordHash = usesPasswordLogin(role)
      ? await bcrypt.hash(payload.password, 12)
      : undefined;

    const registrationPayload = {
      role,
      fullName: payload.fullName.trim(),
      mobile,
      email,
      passwordHash,
      profile: sanitizeProfile(
        payload,
        role
      ),
    };

    const otpResult = await sendOtp({
      mobile,
      purpose: 'REGISTRATION',
      registrationPayload,
    });

    return success(
      res,
      200,
      'Registration OTP sent successfully.',
      otpResult
    );
  } catch (error) {
    next(error);
  }
};

const verifyRegistrationOtp = async (
  req,
  res,
  next
) => {
  try {
    const challenge = await verifyOtp({
      mobile: req.body.mobile,
      purpose: 'REGISTRATION',
      otp: req.body.otp,
    });

    const payload =
      challenge.registrationPayload;

    if (!payload) {
      return failure(
        res,
        400,
        'Registration session is invalid. Please register again.'
      );
    }

    const existingMobile =
      await User.findOne({
        mobile: payload.mobile,
      });

    if (existingMobile) {
      return failure(
        res,
        409,
        'An account with this mobile number already exists.'
      );
    }

    if (payload.email) {
      const existingEmail =
        await User.findOne({
          email: payload.email,
        });

      if (existingEmail) {
        return failure(
          res,
          409,
          'An account with this email address already exists.'
        );
      }
    }

    const normalizedRole =
      normalizeRole(payload.role);

    payload.role = normalizedRole;

    if (
      normalizedRole === ROLES.DEALER &&
      !payload.profile?.dealerId
    ) {
      const count =
        await User.countDocuments({
          role: ROLES.DEALER,
        });

      const generatedDealerId =
        `JVR-DLR-${String(count + 1).padStart(4, '0')}`;

      payload.profile = {
        ...(payload.profile || {}),
        dealerId: generatedDealerId,
      };
    }

    const user = await User.create({
      ...payload,
      isMobileVerified: true,
      status: 'active',
    });

    return issueSession(
      req,
      res,
      user,
      'Registration completed successfully.'
    );
  } catch (error) {
    next(error);
  }
};

/* ============================================================
   PASSWORD LOGIN
   FIXED VERSION
   ============================================================ */

const passwordLogin = async (
  req,
  res,
  next
) => {
  try {
    const email = normalizeEmail(
      req.body.email
    );

    const password = req.body.password;

    // IMPORTANT:
    // Normalize the role received from frontend.
    const role = normalizeRole(
      req.body.role
    );

    if (!email || !password || !role) {
      return failure(
        res,
        400,
        'Email, password and role are required.'
      );
    }

    if (!isValidRole(role)) {
      return failure(
        res,
        400,
        'Invalid login role.'
      );
    }

    if (!usesPasswordLogin(role)) {
      return failure(
        res,
        400,
        'This role uses OTP login instead of password login.'
      );
    }

    /*
     * IMPORTANT FIX:
     *
     * Do NOT search using { email, role } because
     * an old database record may have a different
     * capitalization/format for role.
     *
     * First find the account by normalized email,
     * then normalize the stored role and compare.
     */
    const user = await User.findOne({
      email,
    }).select('+passwordHash');

    if (!user) {
      return failure(
        res,
        401,
        'Invalid email, password or role.'
      );
    }

    /*
     * Normalize BOTH sides.
     *
     * Example:
     * database: "SYSTEM_ADMINISTRATOR"
     * frontend: "system_administrator"
     *
     * or any other supported role format.
     */
    const storedRole = normalizeRole(
      user.role
    );

    if (storedRole !== role) {
      return failure(
        res,
        401,
        'Invalid email, password or role.'
      );
    }

    /*
     * Make sure passwordHash actually exists.
     */
    if (!user.passwordHash) {
      return failure(
        res,
        401,
        'This account does not have a valid password. Please register again or reset your password.'
      );
    }

    /*
     * Compare entered password with the bcrypt
     * hash saved during registration.
     */
    const validPassword =
      await bcrypt.compare(
        String(password),
        user.passwordHash
      );

    if (!validPassword) {
      return failure(
        res,
        401,
        'Invalid email, password or role.'
      );
    }

    if (user.status !== 'active') {
      return failure(
        res,
        403,
        'This account is not active.'
      );
    }

    /*
     * Login successful.
     */
    return issueSession(
      req,
      res,
      user
    );

  } catch (error) {
    console.error(
      'Password login error:',
      error
    );

    next(error);
  }
};

const requestFarmerLoginOtp = async (req, res, next) => {
  try {
    const user = await findUserByMobile(req.body.mobile);
    if (!user) {
      return failure(res, 404, `No account found for mobile ${req.body.mobile || ''}.`);
    }

    if (normalizeRole(user.role) !== ROLES.FARMER) {
      return failure(res, 403, `This mobile belongs to a ${user.role} account, not a farmer account.`);
    }

    if (user.status !== 'active') {
      return failure(res, 403, 'This farmer account is not active.');
    }

    const otpResult = await sendOtp({
      mobile: user.mobile,
      purpose: 'FARMER_LOGIN',
    });

    return success(res, 200, 'Login OTP sent successfully.', otpResult);
  } catch (error) {
    console.error('Farmer OTP error:', error);
    next(error);
  }
};

const verifyFarmerLoginOtp = async (req, res, next) => {
  try {
    const rawMobile = req.body.mobile;
    const user = await findUserByMobile(rawMobile);
    if (!user || user.status !== 'active') {
      return failure(res, 401, 'Farmer account is not available.');
    }

    if (normalizeRole(user.role) !== ROLES.FARMER) {
      return failure(res, 403, `This account belongs to a ${user.role}, not a farmer.`);
    }

    await verifyOtp({
      mobile: user.mobile,
      purpose: 'FARMER_LOGIN',
      otp: req.body.otp,
    });

    user.isMobileVerified = true;
    await user.save();

    return issueSession(req, res, user);
  } catch (error) {
    next(error);
  }
};

const requestDealerLoginOtp = async (req, res, next) => {
  try {
    const user = await findUserByMobile(req.body.mobile);
    if (!user) {
      return failure(res, 404, `No account found for mobile ${req.body.mobile || ''}.`);
    }

    if (normalizeRole(user.role) !== ROLES.DEALER) {
      return failure(res, 403, `This mobile belongs to a ${user.role} account, not a dealer account.`);
    }

    if (user.status !== 'active') {
      return failure(res, 403, 'This dealer account is not active.');
    }

    const otpResult = await sendOtp({
      mobile: user.mobile,
      purpose: 'DEALER_LOGIN',
    });

    return success(res, 200, 'Dealer login OTP sent successfully.', otpResult);
  } catch (error) {
    next(error);
  }
};

const verifyDealerLoginOtp = async (req, res, next) => {
  try {
    const rawMobile = req.body.mobile;
    const user = await findUserByMobile(rawMobile);
    if (!user || user.status !== 'active') {
      return failure(res, 401, 'Dealer account is not available.');
    }

    if (normalizeRole(user.role) !== ROLES.DEALER) {
      return failure(res, 403, `This account belongs to a ${user.role}, not a dealer.`);
    }

    await verifyOtp({
      mobile: user.mobile,
      purpose: 'DEALER_LOGIN',
      otp: req.body.otp,
    });

    user.isMobileVerified = true;
    await user.save();

    return issueSession(req, res, user);
  } catch (error) {
    next(error);
  }
};


/* ============================================================
   MOBILE APP AUTO-ROLE LOGIN
   ------------------------------------------------------------
   These additive endpoints keep the existing web authentication
   contracts unchanged. The mobile client does not ask users to
   choose a role at login: Farmer/Dealer are inferred from mobile
   number for OTP login; Para-veterinary/Veterinarian/Laboratory
   are inferred from email for password login. Government/System
   accounts stay web-only.
   ============================================================ */

const MOBILE_PASSWORD_ROLES = new Set([
  ROLES.PARAVETERINARY,
  ROLES.VETERINARIAN,
  ROLES.LABORATORY,
]);

const requestMobileLoginOtp = async (req, res, next) => {
  try {
    const user = await findUserByMobile(req.body.mobile);
    if (!user) {
      return failure(res, 404, 'No account found for this mobile number.');
    }

    const role = normalizeRole(user.role);
    if (role !== ROLES.FARMER && role !== ROLES.DEALER) {
      return failure(res, 400, 'This account uses email and password login.');
    }

    if (user.status !== 'active') {
      return failure(res, 403, 'This account is not active.');
    }

    const purpose = role === ROLES.DEALER ? 'DEALER_LOGIN' : 'FARMER_LOGIN';
    const otpResult = await sendOtp({ mobile: user.mobile, purpose });

    return success(res, 200, 'Login OTP sent successfully.', otpResult);
  } catch (error) {
    next(error);
  }
};

const verifyMobileLoginOtp = async (req, res, next) => {
  try {
    const user = await findUserByMobile(req.body.mobile);
    if (!user) {
      return failure(res, 401, 'Account is not available.');
    }

    const role = normalizeRole(user.role);
    if (role !== ROLES.FARMER && role !== ROLES.DEALER) {
      return failure(res, 400, 'This account uses email and password login.');
    }

    const purpose = role === ROLES.DEALER ? 'DEALER_LOGIN' : 'FARMER_LOGIN';
    await verifyOtp({ mobile: user.mobile, purpose, otp: req.body.otp });

    if (user.status !== 'active') {
      return failure(res, 403, 'This account is not active.');
    }

    user.isMobileVerified = true;
    await user.save();

    return issueSession(req, res, user);
  } catch (error) {
    next(error);
  }
};

const mobilePasswordLogin = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;

    if (!email || !password) {
      return failure(res, 400, 'Email and password are required.');
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.passwordHash) {
      return failure(res, 401, 'Invalid email or password.');
    }

    const role = normalizeRole(user.role);
    if (role === ROLES.FARMER || role === ROLES.DEALER) {
      return failure(res, 400, 'This account uses mobile number and OTP login.');
    }

    if (role === ROLES.GOVERNMENT || role === ROLES.SYSTEM) {
      return failure(res, 403, 'This account is available through the JeevRaksha web portal.');
    }

    if (!MOBILE_PASSWORD_ROLES.has(role)) {
      return failure(res, 403, 'This account role is not available in the mobile application.');
    }

    const validPassword = await bcrypt.compare(String(password), user.passwordHash);
    if (!validPassword) {
      return failure(res, 401, 'Invalid email or password.');
    }

    if (user.status !== 'active') {
      return failure(res, 403, 'This account is not active.');
    }

    return issueSession(req, res, user);
  } catch (error) {
    next(error);
  }
};

const requestPasswordResetOtp = async (
  req,
  res,
  next
) => {
  try {
    const mobile =
      normalizeMobile(
        req.body.mobile
      );

    const user = await User.findOne({
      mobile,
    });

    if (
      !user ||
      !usesPasswordLogin(user.role)
    ) {
      return failure(
        res,
        404,
        'No password-based account was found for this mobile number.'
      );
    }

    const otpResult = await sendOtp({
      mobile,
      purpose: 'PASSWORD_RESET',
      resetUserId: user._id,
    });

    return success(
      res,
      200,
      'Password reset OTP sent successfully.',
      otpResult
    );
  } catch (error) {
    next(error);
  }
};

const verifyPasswordResetOtp = async (
  req,
  res,
  next
) => {
  try {
    const challenge = await verifyOtp({
      mobile: req.body.mobile,
      purpose: 'PASSWORD_RESET',
      otp: req.body.otp,
    });

    if (!challenge.resetUserId) {
      return failure(
        res,
        400,
        'Password reset session is invalid.'
      );
    }

    return success(
      res,
      200,
      'OTP verified. You can now set a new password.',
      {
        resetToken:
          challenge._id.toString(),
      }
    );
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (
  req,
  res,
  next
) => {
  try {
    const {
      resetToken,
      newPassword,
    } = req.body;

    if (
      !resetToken ||
      !newPassword
    ) {
      return failure(
        res,
        400,
        'Reset token and new password are required.'
      );
    }

    if (
      String(newPassword).length < 8
    ) {
      return failure(
        res,
        400,
        'New password must be at least 8 characters.'
      );
    }

    const OtpChallenge =
      require('../models/OtpChallenge');

    const challenge =
      await OtpChallenge.findById(
        resetToken
      );

    if (
      !challenge ||
      challenge.purpose !==
        'PASSWORD_RESET' ||
      !challenge.consumedAt ||
      challenge.resetCompletedAt ||
      !challenge.resetUserId
    ) {
      return failure(
        res,
        400,
        'Invalid or expired password reset session.'
      );
    }

    const user =
      await User.findById(
        challenge.resetUserId
      ).select('+passwordHash');

    if (
      !user ||
      !usesPasswordLogin(user.role)
    ) {
      return failure(
        res,
        404,
        'User account not found.'
      );
    }

    user.passwordHash =
      await bcrypt.hash(
        newPassword,
        12
      );

    await user.save();

    challenge.resetCompletedAt =
      new Date();

    await challenge.save();

    const {
      revokeAllUserSessions,
    } = require('../services/tokenService');

    await revokeAllUserSessions(
      user._id
    );

    return success(
      res,
      200,
      'Password reset successfully. Please log in again.'
    );
  } catch (error) {
    next(error);
  }
};

const refreshSession = async (
  req,
  res,
  next
) => {
  try {
    const rawToken =
      getRefreshToken(req);

    if (!rawToken) {
      return failure(
        res,
        401,
        'Refresh session not found.'
      );
    }

    const rotated =
      await rotateRefreshSession({
        rawToken,
        req,
      });

    if (!rotated) {
      clearRefreshCookie(res);

      return failure(
        res,
        401,
        'Refresh session expired or revoked.'
      );
    }

    setRefreshCookie(
      res,
      rotated.rawToken,
      rotated.expiresAt
    );

    const accessToken =
      createAccessToken(
        rotated.user
      );

    return success(
      res,
      200,
      'Session refreshed.',
      {
        accessToken,
        user: publicUser(
          rotated.user
        ),
      }
    );
  } catch (error) {
    next(error);
  }
};

const logout = async (
  req,
  res,
  next
) => {
  try {
    await revokeRefreshToken(
      getRefreshToken(req)
    );

    clearRefreshCookie(res);

    return success(
      res,
      200,
      'Logged out successfully.'
    );
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const body = req.body || {};
    const role = normalizeRole(req.user.role);
    if (body.fullName !== undefined) {
      const fullName = String(body.fullName || '').trim();
      if (fullName.length < 2) return failure(res, 400, 'Full name must contain at least 2 characters.');
      req.user.fullName = fullName;
    }

    const current = req.user.profile || {};

    if (body.email !== undefined) {
      const email = normalizeEmail(body.email);
      if (email && email !== req.user.email) {
        const duplicate = await User.findOne({ _id: { $ne: req.user._id }, email });
        if (duplicate) return failure(res, 409, 'Another account already uses this email address.');
      }
      req.user.email = email || undefined;
    }

    if (body.mobile !== undefined) {
      const mobile = normalizeIndianMobile(body.mobile);
      if (!mobile) return failure(res, 400, 'A valid mobile number is required.');
      if (mobile !== req.user.mobile) {
        const duplicate = await User.findOne({ _id: { $ne: req.user._id }, mobile });
        if (duplicate) return failure(res, 409, 'Another account already uses this mobile number.');
      }
      req.user.mobile = mobile;
    }

    req.user.profile = {
      ...current,
      ...sanitizeProfile({ ...current, ...body }, role),
    };


    await req.user.save();
    await writeAudit(req.user, 'PROFILE_UPDATED', { role: req.user.role }, 'Profile');
    return success(res, 200, 'Profile updated successfully.', { user: publicUser(req.user) });
  } catch (error) {
    next(error);
  }
};

const me = async (
  req,
  res
) => {
  return success(
    res,
    200,
    'Current user fetched.',
    {
      user: publicUser(
        req.user
      ),
    }
  );
};

module.exports = {
  requestRegistrationOtp,
  verifyRegistrationOtp,
  passwordLogin,
  requestFarmerLoginOtp,
  verifyFarmerLoginOtp,
  requestDealerLoginOtp,
  verifyDealerLoginOtp,
  requestMobileLoginOtp,
  verifyMobileLoginOtp,
  mobilePasswordLogin,
  requestPasswordResetOtp,
  verifyPasswordResetOtp,
  resetPassword,
  refreshSession,
  logout,
  me,
  updateProfile,
};