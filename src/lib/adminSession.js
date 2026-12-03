const encoder = new TextEncoder();
const SESSION_VERSION = 1;
const SESSION_TTL_SECONDS = 60 * 60 * 8;

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (typeof secret !== "string" || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to a random value of at least 32 characters.");
  }
  return secret;
}

async function signingKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function sign(value) {
  const signature = await crypto.subtle.sign("HMAC", await signingKey(), encoder.encode(value));
  return toBase64Url(new Uint8Array(signature));
}

function safeEqual(left, right) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index];
  return difference === 0;
}

export async function createAdminSession() {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    v: SESSION_VERSION,
    role: "admin",
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
    nonce: crypto.randomUUID(),
  };
  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  return `v1.${encodedPayload}.${await sign(`v1.${encodedPayload}`)}`;
}

export async function verifyAdminSession(token) {
  try {
    if (typeof token !== "string") return null;
    const [version, encodedPayload, signature, ...extra] = token.split(".");
    if (version !== "v1" || !encodedPayload || !signature || extra.length > 0) return null;

    const expectedSignature = await sign(`${version}.${encodedPayload}`);
    if (!safeEqual(encoder.encode(signature), encoder.encode(expectedSignature))) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload)));
    const now = Math.floor(Date.now() / 1000);
    if (
      payload?.v !== SESSION_VERSION ||
      payload?.role !== "admin" ||
      !Number.isInteger(payload?.iat) ||
      !Number.isInteger(payload?.exp) ||
      payload.exp <= now ||
      payload.iat > now + 60 ||
      typeof payload.nonce !== "string"
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function passwordMatches(candidate, expected) {
  if (typeof candidate !== "string" || typeof expected !== "string" || !candidate || !expected) {
    return false;
  }
  const [candidateHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return safeEqual(new Uint8Array(candidateHash), new Uint8Array(expectedHash));
}

export async function rateLimitKey(value) {
  const signature = await crypto.subtle.sign("HMAC", await signingKey(), encoder.encode(value));
  return toBase64Url(new Uint8Array(signature));
}

export const ADMIN_SESSION_COOKIE = "admin_session";
export const ADMIN_SESSION_MAX_AGE = SESSION_TTL_SECONDS;
