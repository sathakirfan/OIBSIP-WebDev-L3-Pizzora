const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');
const {
  registerSchema,
  loginSchema,
  googleLoginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} = require('../validators/authValidators');

const router = express.Router();

const authSensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

router.post('/register', authSensitiveLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authSensitiveLimiter, validateBody(loginSchema), authController.login);
router.post('/google', authSensitiveLimiter, validateBody(googleLoginSchema), authController.googleLogin);
router.post('/logout', authController.logout);
router.post('/verify-email', validateBody(verifyEmailSchema), authController.verifyEmail);
router.post('/resend-verification', protect, authSensitiveLimiter, authController.resendVerification);
router.post('/forgot-password', authSensitiveLimiter, validateBody(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', authSensitiveLimiter, validateBody(resetPasswordSchema), authController.resetPassword);
router.get('/me', protect, authController.getMe);

module.exports = router;
