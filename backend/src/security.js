const crypto = require("node:crypto");
const { promisify } = require("node:util");

const scrypt = promisify(crypto.scrypt);
const tokenSecret =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === "production" ? "" : "local-development-only-change-before-deploy");

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const digest = await scrypt(password, salt, 64);
  return `${salt.toString("base64url")}.${digest.toString("base64url")}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string") return false;
  const [saltText, digestText] = storedHash.split(".");
  if (!saltText || !digestText) return false;
  const expected = Buffer.from(digestText, "base64url");
  const actual = await scrypt(password, Buffer.from(saltText, "base64url"), 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function signToken(payload, lifetimeSeconds = 60 * 60 * 12) {
  if (!tokenSecret) throw new Error("JWT_SECRET is required in production.");
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + lifetimeSeconds })
  ).toString("base64url");
  const unsigned = `${header}.${body}`;
  const signature = crypto.createHmac("sha256", tokenSecret).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

function verifyToken(token) {
  if (!tokenSecret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const unsigned = `${header}.${body}`;
  const expected = crypto.createHmac("sha256", tokenSecret).update(unsigned).digest();
  const supplied = Buffer.from(signature, "base64url");
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return payload.exp > Math.floor(Date.now() / 1000) ? payload : null;
  } catch {
    return null;
  }
}

function constantTimeTextEqual(left = "", right = "") {
  const leftHash = crypto.createHash("sha256").update(String(left)).digest();
  const rightHash = crypto.createHash("sha256").update(String(right)).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  constantTimeTextEqual,
  authConfigured: Boolean(tokenSecret),
};
