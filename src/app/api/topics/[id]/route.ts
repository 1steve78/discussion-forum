import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { jsonError, readJsonBody } from "@/lib/api-response";
import {
  getApprovedOpinionsForTopic,
  getLockedHandleForTopic,
} from "@/lib/data/opinions";
import { deleteTopic, getTopicById, updateTopic } from "@/lib/data/topics";
import {
  anonymousTokenSchema,
  formatZodError,
  updateTopicSchema,
  uuidSchema,
} from "@/lib/validators";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid topic identifier.", 400);
  }

  const rawToken = request.headers.get("x-anon-token") ?? undefined;
  const parsedToken = rawToken
    ? anonymousTokenSchema.safeParse(rawToken)
    : null;
  const viewerToken = parsedToken?.success ? parsedToken.data : undefined;

  const [topic, opinions, lockedHandle] = await Promise.all([
    getTopicById(id),
    getApprovedOpinionsForTopic(id, viewerToken),
    viewerToken ? getLockedHandleForTopic(id, viewerToken) : Promise.resolve(null),
  ]);

  if (!topic) {
    return jsonError("Topic not found.", 404);
  }

  return NextResponse.json({ topic, opinions, lockedHandle });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid topic identifier.", 400);
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = updateTopicSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(formatZodError(parsed.error), 400);
  }

  const updated = await updateTopic(id, parsed.data);
  if (!updated) {
    return jsonError("Topic not found.", 404);
  }

  return NextResponse.json({ topic: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonError("Invalid topic identifier.", 400);
  }

  const deleted = await deleteTopic(id);
  if (!deleted) {
    return jsonError("Topic not found.", 404);
  }

  return NextResponse.json({ deleted: true });
}
