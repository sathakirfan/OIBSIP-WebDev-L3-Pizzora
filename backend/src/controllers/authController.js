const authService = require('../services/authService');
const { sendSuccess } = require('../utils/apiResponse');
const { setAuthCookie, clearAuthCookie } = require('../utils/token');

const register = async (req, res, next) => {
  try {
    const { user, token, smtpConfigured } = await authService.registerCustomer(req.body);
    setAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 201,
      message: smtpConfigured
        ? 'Account created. Please check your email to verify your account.'
        : 'Account created. Verification email logged in server dev console (SMTP not configured).',
      data: { user, token },
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, token } = await authService.loginUser(req.body);
    setAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Logged in successfully',
      data: { user, token },
    });
  } catch (err) {
    return next(err);
  }
};

const googleLogin = async (req, res, next) => {
  try {
    const { user, token } = await authService.loginWithGoogle(req.body);
    setAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Signed in with Google successfully',
      data: { user, token },
    });
  } catch (err) {
    return next(err);
  }
};

const logout = (_req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
  });
};

const verifyEmail = async (req, res, next) => {
  try {
    const { user, token } = await authService.verifyEmailByToken(req.body.token);
    setAuthCookie(res, token);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Email verified successfully',
      data: { user, token },
    });
  } catch (err) {
    return next(err);
  }
};

const resendVerification = async (req, res, next) => {
  try {
    const { smtpConfigured } = await authService.resendVerification(req.user._id);
    return sendSuccess(res, {
      statusCode: 200,
      message: smtpConfigured
        ? 'Verification link sent to your email address.'
        : 'Verification link generated (check server dev console; SMTP not configured).',
    });
  } catch (err) {
    return next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    await authService.requestPasswordReset(req.body.email);
    return sendSuccess(res, {
      statusCode: 200,
      message:
        'If an account exists for that email, a password reset link has been sent.',
    });
  } catch (err) {
    return next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    await authService.resetPasswordByToken(req.body);
    clearAuthCookie(res);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Password reset successfully. Please log in with your new password.',
    });
  } catch (err) {
    return next(err);
  }
};

const getMe = (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Authenticated user retrieved',
    data: { user: req.user.toJSON() },
  });
};

module.exports = {
  register,
  login,
  googleLogin,
  logout,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getMe,
};
