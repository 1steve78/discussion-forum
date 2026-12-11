import { NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  isAdminAuthenticated,
  isAdminAuthConfigured,
  setAdminSessionCookie,
  verifyAdminPasscode,
} from "@/lib/admin-auth";
import { jsonError, rateLimitError, readJsonBody } from "@/lib/api-response";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { adminLoginSchema, formatZodError } from "@/lib/validators";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    configured: isAdminAuthConfigured(),
  });
}

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return jsonError(
      "SYSOP_NOT_CONFIGURED: Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET in .env.local.",
      503
    );
  }

  const ipHash = getClientIpHash(request.headers);
  const rate = checkRateLimit("adminLogin", ipHash);
  if (!rate.allowed) {
    return rateLimitError(
      rate.retryAfterSeconds,
      `SECURITY LOCKOUT: Too many failed attempts. Retry in ${rate.retryAfterSeconds}s.`
    );
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  if (!verifyAdminPasscode(parsed.data.passcode)) {
    return jsonError("ACCESS DENIED: Invalid SysOp passcode.", 401);
  }

  await setAdminSessionCookie();
  return NextResponse.json({ authenticated: true });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ authenticated: false });
}
