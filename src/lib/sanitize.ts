import crypto from "node:crypto";

const CONTROL_CHARS_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;
const INVISIBLE_BIDI_RE = /[\u200B-\u200D\uFEFF\u202A-\u202E\u2066-\u2069]/g;
const HTML_TAG_RE = /<\/?[a-zA-Z][^>]*>/g;

/**
 * Strips control bytes, bidi overrides, and HTML tags while preserving plain prose.
 */
export function sanitizePlainText(
  input: string,
  options: { preserveNewlines?: boolean } = {}
): string {
  const { preserveNewlines = true } = options;

  let cleaned = input
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS_RE, "")
    .replace(INVISIBLE_BIDI_RE, "")
    .replace(HTML_TAG_RE, "");

  if (preserveNewlines) {
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");
  } else {
    cleaned = cleaned.replace(/\s+/g, " ");
  }

  return cleaned.trim();
}

/**
 * Generates a 4-digit anonymous BBS slip identifier (e.g. "#ANON-4821").
 */
export function generateAnonSlipCode(): string {
  const num = crypto.randomInt(1000, 10000);
  return `#ANON-${num}`;
}

/**
 * Verifies an optional form-load timestamp to reject instantaneous bot posts.
 */
export function hasValidDwellTime(
  formLoadedAt: number | undefined,
  minMs = 1500
): boolean {
  if (formLoadedAt === undefined) return true;
  if (!Number.isFinite(formLoadedAt)) return false;

  const elapsed = Date.now() - formLoadedAt;
  return elapsed >= minMs && elapsed <= 24 * 60 * 60 * 1000;
}
