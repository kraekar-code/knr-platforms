import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;
const PREFIX = "scrypt";

/** "scrypt:<salt hex>:<hash hex>". No "$", so the value survives .env files untouched. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `${PREFIX}:${salt.toString("hex")}:${hash.toString("hex")}`;
}

// Compared against when no valid hash is configured, so a failed login costs the same either way.
const DUMMY = { salt: Buffer.alloc(16), hash: Buffer.alloc(KEY_LENGTH) };

function parse(stored: string): { salt: Buffer; hash: Buffer } | null {
  const [prefix, saltHex, hashHex, ...rest] = stored.split(":");
  if (prefix !== PREFIX || rest.length > 0 || !saltHex || !hashHex) return null;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) return null;
  const hash = Buffer.from(hashHex, "hex");
  if (hash.length !== KEY_LENGTH) return null;
  return { salt: Buffer.from(saltHex, "hex"), hash };
}

export function verifyPassword(password: string, stored: string): boolean {
  const parsed = parse(stored);
  const { salt, hash } = parsed ?? DUMMY;
  const candidate = scryptSync(password, salt, KEY_LENGTH);
  return timingSafeEqual(candidate, hash) && parsed !== null;
}

/** Checks the single back office account, configured by ADMIN_EMAIL and ADMIN_PASSWORD_HASH. */
export function verifyCredentials(email: string, password: string): boolean {
  const expectedEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  const passwordOk = verifyPassword(password, process.env.ADMIN_PASSWORD_HASH ?? "");
  const emailOk = expectedEmail !== "" && email.trim().toLowerCase() === expectedEmail;
  return passwordOk && emailOk;
}
