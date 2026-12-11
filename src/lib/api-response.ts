import { NextResponse } from "next/server";

/**
 * Safely parses a JSON request body, returning null on malformed JSON.
 */
export async function readJsonBody(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/**
 * Returns a consistent JSON error response.
 */
export function jsonError(
  message: string,
  status: number,
  extraHeaders?: HeadersInit
): NextResponse {
  return NextResponse.json(
    { error: message },
    { status, headers: extraHeaders }
  );
}

/**
 * Returns a 429 rate-limit response with a standard Retry-After header.
 */
export function rateLimitError(
  retryAfterSeconds: number,
  message: string
): NextResponse {
  return jsonError(message, 429, {
    "Retry-After": String(retryAfterSeconds),
  });
}
