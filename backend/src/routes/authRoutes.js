const express = require('express');
const multer = require('multer');
const { requireAuth } = require('../middleware/authMiddleware');
const controller = require('../controllers/authController');
const profilePhotoController = require('../controllers/profilePhotoController');

const router = express.Router();

const profilePhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(allowed ? null : new Error('Profile photo must be JPEG, PNG, or WEBP.'), allowed);
  },
});

router.post('/register/request-otp', controller.requestRegistrationOtp);
router.post('/register/verify-otp', controller.verifyRegistrationOtp);

router.post('/login/password', controller.passwordLogin);
router.post('/login/farmer/request-otp', controller.requestFarmerLoginOtp);
router.post('/login/farmer/verify-otp', controller.verifyFarmerLoginOtp);
router.post('/login/dealer/request-otp', controller.requestDealerLoginOtp);
router.post('/login/dealer/verify-otp', controller.verifyDealerLoginOtp);

// Mobile app auto-role login. Existing web endpoints above remain unchanged.
router.post('/login/mobile/request-otp', controller.requestMobileLoginOtp);
router.post('/login/mobile/verify-otp', controller.verifyMobileLoginOtp);
router.post('/login/mobile/password', controller.mobilePasswordLogin);

// Generic Mobile OTP Aliases
router.post('/mobile/register', controller.requestRegistrationOtp);
router.post('/mobile/login', (req, res, next) => {
  const role = String(req.body?.role || '').toLowerCase();
  if (role.includes('dealer')) {
    return controller.verifyDealerLoginOtp(req, res, next);
  }
  return controller.verifyFarmerLoginOtp(req, res, next);
});

router.post('/password/forgot/request-otp', controller.requestPasswordResetOtp);
router.post('/password/forgot/verify-otp', controller.verifyPasswordResetOtp);
router.post('/password/reset', controller.resetPassword);

router.post('/refresh', controller.refreshSession);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);
router.put('/profile', requireAuth, controller.updateProfile);
router.get('/profile/photo', requireAuth, profilePhotoController.get);
router.post('/profile/photo', requireAuth, profilePhotoUpload.single('photo'), profilePhotoController.upload);
router.delete('/profile/photo', requireAuth, profilePhotoController.remove);


router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ success: false, message: 'Profile photo must be 2 MB or smaller.' });
  }
  if (error?.message === 'Profile photo must be JPEG, PNG, or WEBP.') {
    return res.status(400).json({ success: false, message: error.message });
  }
  next(error);
});

module.exports = router;
