const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const Order = require('../models/Order');
const env = require('../config/env');
const AppError = require('../utils/appError');
const { generateRandomToken, hashToken, signJwt } = require('../utils/token');
const { sendEmail, isSmtpConfigured } = require('./emailService');
const {
  verificationEmailTemplate,
  passwordResetEmailTemplate,
} = require('../templates/emailTemplates');

const googleOAuthClient = new OAuth2Client();

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

const dispatchVerificationEmail = async (user, rawToken) => {
  const verificationUrl = `${env.clientUrl}/verify-email?token=${rawToken}`;
  const template = verificationEmailTemplate({
    name: user.name,
    verificationUrl,
  });

  const emailResult = await sendEmail({
    to: user.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (!isSmtpConfigured() && env.nodeEnv === 'development') {
    console.info(`[Dev Verification Link for ${user.email}]: ${verificationUrl}`);
  }

  return emailResult;
};

const registerCustomer = async ({ name, email, phone, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const rawToken = generateRandomToken();
  const tokenHash = hashToken(rawToken);

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: 'customer',
    isVerified: false,
    verificationTokenHash: tokenHash,
    verificationTokenExpires: new Date(Date.now() + VERIFICATION_TTL_MS),
  });

  await dispatchVerificationEmail(user, rawToken);

  const jwtToken = signJwt(user);
  return {
    user: user.toJSON(),
    token: jwtToken,
    smtpConfigured: isSmtpConfigured(),
  };
};

const loginUser = async ({ email, password, requiredRole = null }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (user.authProvider === 'google' && !user.password) {
    throw new AppError('This account uses Google Sign-In. Please click Continue with Google.', 400);
  }

  const passwordMatches = await user.comparePassword(password);
  if (!passwordMatches) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (requiredRole && user.role !== requiredRole) {
    throw new AppError('Access denied for this portal.', 403);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const jwtToken = signJwt(user);
  return {
    user: user.toJSON(),
    token: jwtToken,
  };
};

const verifyGoogleIdToken = async (credential) => {
  if (!env.googleClientId) {
    throw new AppError('Google sign-in is not configured on the server.', 503);
  }

  let ticket;
  try {
    ticket = await googleOAuthClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
  } catch {
    throw new AppError('Invalid or expired Google sign-in token.', 401);
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.email || !payload.sub) {
    throw new AppError('Unable to verify Google account details.', 401);
  }

  if (!payload.email_verified) {
    throw new AppError('Please verify your email address with Google first.', 401);
  }

  return payload;
};

const loginWithGoogle = async ({ credential }) => {
  const payload = await verifyGoogleIdToken(credential);
  const normalizedEmail = payload.email.toLowerCase().trim();

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
  });

  if (user) {
    if (!user.isActive) {
      throw new AppError('Your account is currently disabled.', 403);
    }

    if (user.role === 'admin') {
      throw new AppError(
        'Admin accounts must sign in through the Admin Portal with email and password.',
        403
      );
    }

    if (!user.googleId) {
      user.googleId = payload.sub;
    }
    if (!user.isVerified) {
      user.isVerified = true;
      user.verificationTokenHash = undefined;
      user.verificationTokenExpires = undefined;
    }
    if (payload.picture && !user.avatar) {
      user.avatar = payload.picture;
    }
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });
  } else {
    const displayName = (payload.name || normalizedEmail.split('@')[0] || 'PIZZORA Guest')
      .trim()
      .slice(0, 80);

    user = await User.create({
      name: displayName.length >= 2 ? displayName : `${displayName} Guest`,
      email: normalizedEmail,
      authProvider: 'google',
      googleId: payload.sub,
      avatar: payload.picture || '',
      role: 'customer',
      isVerified: true,
      lastLoginAt: new Date(),
    });
  }

  const jwtToken = signJwt(user);
  return {
    user: user.toJSON(),
    token: jwtToken,
  };
};

const verifyEmailByToken = async (rawToken) => {
  const tokenHash = hashToken(rawToken);

  const user = await User.findOne({
    verificationTokenHash: tokenHash,
    verificationTokenExpires: { $gt: new Date() },
  }).select('+verificationTokenHash +verificationTokenExpires');

  if (!user) {
    throw new AppError('Verification link is invalid or has expired.', 400);
  }

  user.isVerified = true;
  user.verificationTokenHash = undefined;
  user.verificationTokenExpires = undefined;
  await user.save({ validateBeforeSave: false });

  const jwtToken = signJwt(user);
  return {
    user: user.toJSON(),
    token: jwtToken,
  };
};

const resendVerification = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Account not found.', 404);
  }
  if (user.isVerified) {
    throw new AppError('Your email is already verified.', 400);
  }

  const rawToken = generateRandomToken();
  user.verificationTokenHash = hashToken(rawToken);
  user.verificationTokenExpires = new Date(Date.now() + VERIFICATION_TTL_MS);
  await user.save({ validateBeforeSave: false });

  await dispatchVerificationEmail(user, rawToken);
  return { smtpConfigured: isSmtpConfigured() };
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email, isActive: true });
  if (!user) {
    return { smtpConfigured: isSmtpConfigured() };
  }

  await PasswordResetToken.deleteMany({ user: user._id, usedAt: null });

  const rawToken = generateRandomToken();
  const tokenHash = hashToken(rawToken);

  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
  const template = passwordResetEmailTemplate({
    name: user.name,
    resetUrl,
  });

  await sendEmail({
    to: user.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (!isSmtpConfigured() && env.nodeEnv === 'development') {
    console.info(`[Dev Password Reset Link for ${user.email}]: ${resetUrl}`);
  }

  return { smtpConfigured: isSmtpConfigured() };
};

const resetPasswordByToken = async ({ token, password }) => {
  const tokenHash = hashToken(token);

  const resetRecord = await PasswordResetToken.findOne({
    tokenHash,
    usedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!resetRecord) {
    throw new AppError('Password reset link is invalid or has expired.', 400);
  }

  const user = await User.findById(resetRecord.user).select('+password');
  if (!user || !user.isActive) {
    throw new AppError('Account not found or inactive.', 404);
  }

  user.password = password;
  await user.save();

  resetRecord.usedAt = new Date();
  await resetRecord.save();

  return true;
};

const updateUserProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.addresses !== undefined) {
    const normalized = updates.addresses.map((addr, index) => ({
      ...addr,
      isDefault: addr.isDefault || (index === 0 && !updates.addresses.some((a) => a.isDefault)),
    }));
    user.addresses = normalized;
  }

  await user.save();
  return user.toJSON();
};

const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User not found.', 404);
  }

  if (!user.password) {
    throw new AppError('Google sign-in accounts do not have a local password to change.', 400);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.password = newPassword;
  await user.save();
  return true;
};

const getUserOrders = async (userId) => {
  return Order.find({ customer: userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
};

module.exports = {
  registerCustomer,
  loginUser,
  loginWithGoogle,
  verifyGoogleIdToken,
  googleOAuthClient,
  verifyEmailByToken,
  resendVerification,
  requestPasswordReset,
  resetPasswordByToken,
  updateUserProfile,
  changeUserPassword,
  getUserOrders,
};
