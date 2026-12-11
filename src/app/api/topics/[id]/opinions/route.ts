import { NextResponse } from "next/server";
import { jsonError, rateLimitError, readJsonBody } from "@/lib/api-response";
import { createOpinionForTopic } from "@/lib/data/opinions";
import {
  checkRateLimit,
  getClientIpHash,
  getTopicRateLimitKey,
} from "@/lib/rate-limit";
import { hasValidDwellTime } from "@/lib/sanitize";
import {
  createOpinionSchema,
  formatZodError,
  uuidSchema,
} from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid topic identifier.", 400);
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = createOpinionSchema.safeParse(body);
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
  const topicRateKey = getTopicRateLimitKey(ipHash, id);

  const cooldown = checkRateLimit("opinionCooldown", topicRateKey);
  if (!cooldown.allowed) {
    return rateLimitError(
      cooldown.retryAfterSeconds,
      `MODEM BUSY: Wait ${cooldown.retryAfterSeconds}s before transmitting on this topic.`
    );
  }

  const perMinute = checkRateLimit("opinionPerTopicMinute", topicRateKey);
  if (!perMinute.allowed) {
    return rateLimitError(
      perMinute.retryAfterSeconds,
      `TOPIC LIMIT: Max 3 transmissions per minute on a topic. Retry in ${perMinute.retryAfterSeconds}s.`
    );
  }

  const result = await createOpinionForTopic(id, {
    authorName: parsed.data.authorName,
    anonymousToken: parsed.data.anonymousToken,
    content: parsed.data.content,
  });

  if (!result.ok) {
    if (result.code === "NOT_FOUND") {
      return jsonError("Topic not found.", 404);
    }
    if (result.code === "HANDLE_TAKEN") {
      return jsonError(
        "CALLSIGN TAKEN: That name is already active in this topic. Choose another callsign.",
        409
      );
    }
    return jsonError(
      "THREAD LOCKED BY SYSOP [CLOSED]. Write access is disabled.",
      403
    );
  }

  return NextResponse.json(
    {
      opinion: result.opinion,
      lockedHandle: result.lockedHandle,
    },
    { status: 201 }
  );
}
