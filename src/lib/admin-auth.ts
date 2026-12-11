import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "confession_sysop";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const TOKEN_VERSION = "v1";

function isPlaceholderValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return trimmed.length === 0 || trimmed.startsWith("replace-with-");
}

function getAdminSecrets(): { password: string; sessionSecret: string } | null {
  const password = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (isPlaceholderValue(password) || isPlaceholderValue(sessionSecret)) {
    return null;
  }

  return {
    password: password!,
    sessionSecret: sessionSecret!,
  };
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function signPayload(payload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("base64url");
}

/**
 * Checks whether server-side SysOp credentials are configured without placeholders.
 */
export function isAdminAuthConfigured(): boolean {
  return getAdminSecrets() !== null;
}

/**
 * Constant-time comparison of the submitted passcode against ADMIN_PASSWORD.
 */
export function verifyAdminPasscode(passcode: string): boolean {
  const secrets = getAdminSecrets();
  if (!secrets || !passcode) return false;

  return crypto.timingSafeEqual(
    sha256Digest(passcode),
    sha256Digest(secrets.password)
  );
}

/**
 * Generates an HMAC-SHA256 signed session token containing an expiration timestamp.
 */
export function createSessionToken(): string {
  const secrets = getAdminSecrets();
  if (!secrets) {
    throw new Error(
      "ADMIN_PASSWORD and ADMIN_SESSION_SECRET must be configured."
    );
  }

  const expiresAt = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${TOKEN_VERSION}.${expiresAt}.${nonce}`;
  const signature = signPayload(payload, secrets.sessionSecret);
  return `${payload}.${signature}`;
}

/**
 * Verifies signature integrity and expiration of a SysOp session cookie token.
 */
export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secrets = getAdminSecrets();
  if (!secrets) return false;

  const parts = token.split(".");
  if (parts.length !== 4) return false;

  const [version, expiresAtStr, nonce, providedSignature] = parts;
  if (version !== TOKEN_VERSION || !expiresAtStr || !nonce || !providedSignature) {
    return false;
  }

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
    return false;
  }

  const payload = `${version}.${expiresAtStr}.${nonce}`;
  const expectedSignature = signPayload(payload, secrets.sessionSecret);

  const providedBuf = Buffer.from(providedSignature, "utf8");
  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Checks the incoming request cookies for a valid SysOp session.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

/**
 * Issues the HTTP-only SysOp session cookie on the current response.
 */
export async function setAdminSessionCookie(): Promise<void> {
  const token = createSessionToken();
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

/**
 * Clears the SysOp session cookie.
 */
export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
