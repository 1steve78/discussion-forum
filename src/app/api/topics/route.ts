import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { jsonError, readJsonBody } from "@/lib/api-response";
import { createTopic, getTopicsList } from "@/lib/data/topics";
import { createTopicSchema, formatZodError } from "@/lib/validators";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const filter = status === "active" ? "active" : "all";

  const topics = await getTopicsList(filter);
  return NextResponse.json({ topics });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return jsonError("SYSOP_AUTH_REQUIRED", 401);
  }

  const body = await readJsonBody(request);
  if (!body || typeof body !== "object") {
    return jsonError("Invalid JSON request body.", 400);
  }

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
