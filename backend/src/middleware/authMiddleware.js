const User = require('../models/User');
const AppError = require('../utils/appError');
const { COOKIE_NAME, verifyJwt } = require('../utils/token');

const extractToken = (req) => {
  if (req.cookies?.[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const protect = async (req, _res, next) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    let decoded;
    try {
      decoded = verifyJwt(token);
    } catch {
      return next(new AppError('Invalid or expired session token. Please log in again.', 401));
    }

    const user = await User.findById(decoded.sub);
    if (!user || !user.isActive) {
      return next(new AppError('Account not found or inactive.', 401));
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
};

const requireVerified = (req, _res, next) => {
  if (!req.user?.isVerified) {
    return next(
      new AppError(
        'Please verify your email address before accessing this feature.',
        403
      )
    );
  }
  return next();
};

const authorizeRoles = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new AppError('You do not have permission to access this resource.', 403)
    );
  }
  return next();
};

module.exports = {
  protect,
  requireVerified,
  authorizeRoles,
};
