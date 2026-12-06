/** MOCK ONLY. Not secure hashing; the real API uses Argon2id/bcrypt (FR-AUTH-08). */
export function mockHash(password: string): string {
  let h = 5381;
  for (let i = 0; i < password.length; i++) h = ((h << 5) + h + password.charCodeAt(i)) | 0;
  return `mock$${(h >>> 0).toString(36)}$${password.length}`;
}
export function randomToken(len = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
