import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/** @param {string} password @param {string} salt @returns {Promise<Buffer>} */
function deriveKey(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      },
    );
  });
}

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await deriveKey(password, salt);
  return `scrypt-v1$${salt}$${key.toString("hex")}`;
}

/** @param {string} password @param {string | undefined} storedHash */
export async function verifyPassword(password, storedHash) {
  const parts = storedHash?.split("$") ?? [];
  const valid =
    parts.length === 3 &&
    parts[0] === "scrypt-v1" &&
    /^[a-f0-9]{32}$/.test(parts[1]) &&
    /^[a-f0-9]{128}$/.test(parts[2]);
  // Spend the same KDF work for unknown users and unsupported hashes.
  const key = await deriveKey(password, valid ? parts[1] : "0".repeat(32));
  const expected = valid ? Buffer.from(parts[2], "hex") : Buffer.alloc(64);
  return timingSafeEqual(key, expected) && valid;
}
