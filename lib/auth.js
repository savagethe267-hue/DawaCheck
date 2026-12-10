const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'dawacheck_token';
const BCRYPT_COST = 10;
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

const loginAttempts = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 12;

function getAuthSecret() {
  const configured = (process.env.AUTH_SECRET || '').trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  return EPHEMERAL_DEV_SECRET;
}

async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

async function verifyPassword(password, passwordHash) {
  if (!password || !passwordHash) return false;
  return bcrypt.compare(password, passwordHash);
}

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user.id || user._id),
      email: user.email,
      name: user.name
    },
    getAuthSecret(),
    { expiresIn: '7d' }
  );
}

function verifyAuthToken(token) {
  try {
    return jwt.verify(token, getAuthSecret());
  } catch (_err) {
    return null;
  }
}

function setAuthCookie(res, token) {
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function clearAuthCookie(res) {
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/'
  });
}

function extractTokenFromRequest(req) {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  if (cookieToken) return cookieToken;

  const authHeader = req.get('authorization') || '';
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function checkLoginRateLimit(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.windowStart > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 0, windowStart: now });
    return { allowed: true, remaining: MAX_LOGIN_ATTEMPTS };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    const retryAfterSec = Math.ceil((LOGIN_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, remaining: MAX_LOGIN_ATTEMPTS - entry.count };
}

function recordFailedLogin(key) {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || now - entry.windowStart > LOGIN_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogins(key) {
  loginAttempts.delete(key);
}

module.exports = {
  COOKIE_NAME,
  hashPassword,
  verifyPassword,
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
  extractTokenFromRequest,
  checkLoginRateLimit,
  recordFailedLogin,
  clearFailedLogins
};
