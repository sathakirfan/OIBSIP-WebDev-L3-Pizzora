const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const COOKIE_NAME = 'pizzora_token';

const generateRandomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const signJwt = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpire,
    }
  );

const verifyJwt = (token) => jwt.verify(token, env.jwtSecret);

const getCookieOptions = () => ({
  httpOnly: true,
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: env.jwtCookieExpire * 24 * 60 * 60 * 1000,
  path: '/',
});

const setAuthCookie = (res, token) => {
  res.cookie(COOKIE_NAME, token, getCookieOptions());
};

const clearAuthCookie = (res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
  });
};

module.exports = {
  COOKIE_NAME,
  generateRandomToken,
  hashToken,
  signJwt,
  verifyJwt,
  setAuthCookie,
  clearAuthCookie,
};
