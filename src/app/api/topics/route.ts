import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { jsonError, rateLimitError, readJsonBody } from "@/lib/api-response";
import { createTopic, getTopicsList } from "@/lib/data/topics";
import { checkRateLimit, getClientIpHash } from "@/lib/rate-limit";
import { hasValidDwellTime } from "@/lib/sanitize";
import {
  createPublicTopicSchema,
  createTopicSchema,
  formatZodError,
} from "@/lib/validators";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const filter = status === "active" ? "active" : "all";

  const topics = await getTopicsList(filter);
  return NextResponse.json({ topics });
}

export async function POST(request: Request) {
  const isAdmin = await isAdminAuthenticated();

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  if (isAdmin) {
    const parsed = createTopicSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(formatZodError(parsed.error), 400);
    }

    const topic = await createTopic({
      title: parsed.data.title,
      description: parsed.data.description,
      isFeatured: parsed.data.isFeatured,
      expiresAt: parsed.data.expiresAt ?? null,
    });

    return NextResponse.json({ topic }, { status: 201 });
  }

  // Non-admin callers may start new discussions without gaining SysOp powers
  if (
    "isFeatured" in body &&
    Boolean((body as { isFeatured?: unknown }).isFeatured)
  ) {
    return jsonError(
      "SYSOP_AUTH_REQUIRED: Only SysOp can pin Question of the Week.",
      403
    );
  }

  const parsed = createPublicTopicSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  if (parsed.data.websiteUrl.trim().length > 0) {
    return jsonError(
      "Automated bot transmission rejected by firewall.",
      400
    );
  }

  if (!hasValidDwellTime(parsed.data.formLoadedAt)) {
    return jsonError(
      "Transmission submitted too quickly. Wait a moment and retry.",
      400
    );
  }

  const ipHash = getClientIpHash(request.headers);

  const cooldown = checkRateLimit("topicCooldown", ipHash);
  if (!cooldown.allowed) {
    return rateLimitError(
      cooldown.retryAfterSeconds,
      `MODEM BUSY: Wait ${cooldown.retryAfterSeconds}s before opening another topic.`
    );
  }

  const perHour = checkRateLimit("topicPerHour", ipHash);
  if (!perHour.allowed) {
    return rateLimitError(
      perHour.retryAfterSeconds,
      `TOPIC LIMIT: Max 5 new topics per hour. Retry in ${perHour.retryAfterSeconds}s.`
    );
  }

  const topic = await createTopic({
    title: parsed.data.title,
    description: parsed.data.description,
    isFeatured: false,
    expiresAt: parsed.data.expiresAt ?? null,
  });

  return NextResponse.json({ topic }, { status: 201 });
}
