import jwt from 'jsonwebtoken';

const DURATION_UNITS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationMs(value, fallbackMs = 7 * 24 * 60 * 60 * 1000) {
  if (typeof value === 'number' && Number.isFinite(value)) return value * 1000;
  if (typeof value !== 'string') return fallbackMs;
  const match = value.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = DURATION_UNITS[match[2].toLowerCase()];
  return amount * unit;
}

export function signSessionToken(user, env) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    }
  );
}

export function verifySessionToken(token, env) {
  return jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });
}

export function getCookieOptions(env) {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: parseDurationMs(env.JWT_EXPIRES_IN),
  };
}

export function setAuthCookie(res, token, env) {
  res.cookie(env.COOKIE_NAME, token, getCookieOptions(env));
}

export function clearAuthCookie(res, env) {
  const { maxAge, ...base } = getCookieOptions(env);
  res.clearCookie(env.COOKIE_NAME, base);
}
