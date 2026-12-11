import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { jsonError, readJsonBody } from "@/lib/api-response";
import {
  applyModerationAction,
  getModerationQueue,
} from "@/lib/data/moderation";
import {
  formatZodError,
  moderationActionSchema,
  uuidSchema,
} from "@/lib/validators";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const queue = await getModerationQueue();
  return NextResponse.json(queue);
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = moderationActionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const applied = await applyModerationAction(parsed.data);
  if (!applied) {
    return jsonError("Target record not found.", 404);
  }

  const queue = await getModerationQueue();
  return NextResponse.json({ ok: true, queue });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const { searchParams } = new URL(request.url);
  let opinionId = searchParams.get("opinionId") ?? undefined;

  if (!opinionId) {
    const body = await readJsonBody(request);
    if (body && typeof body === "object" && "opinionId" in body) {
      const candidate = (body as { opinionId?: unknown }).opinionId;
      if (typeof candidate === "string") {
        opinionId = candidate;
      }
    }
  }

  if (!opinionId || !uuidSchema.safeParse(opinionId).success) {
    return jsonError("Valid opinionId is required.", 400);
  }

  const purged = await applyModerationAction({
    action: "purge_opinion",
    opinionId,
  });

  if (!purged) {
    return jsonError("Opinion not found.", 404);
  }

  const queue = await getModerationQueue();
  return NextResponse.json({ ok: true, queue });
}
