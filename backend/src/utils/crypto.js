import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import crypto from 'crypto';

export async function hashPassword(password) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export function makeOpaqueToken() {
  return nanoid(64);
}

export function sha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}
