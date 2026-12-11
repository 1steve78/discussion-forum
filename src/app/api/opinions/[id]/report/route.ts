import { NextResponse } from "next/server";
import { jsonError, rateLimitError, readJsonBody } from "@/lib/api-response";
import { createOpinionReport } from "@/lib/data/opinions";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import {
  createReportSchema,
  formatZodError,
  uuidSchema,
} from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid opinion identifier.", 400);
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createReportSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const ipHash = getClientIpHash(request.headers);
  const rate = checkRateLimit("report", ipHash);
  if (!rate.allowed) {
    return rateLimitError(
      rate.retryAfterSeconds,
      `Report rate limit reached. Retry in ${rate.retryAfterSeconds}s.`
    );
  }

  const result = await createOpinionReport(
    id,
    parsed.data.reason,
    parsed.data.anonymousToken
  );

  if (!result.ok) {
    return jsonError("Opinion not found.", 404);
  }

  return NextResponse.json(
    { alreadyReported: result.alreadyReported },
    { status: result.alreadyReported ? 200 : 201 }
  );
}
