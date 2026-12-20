export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}
