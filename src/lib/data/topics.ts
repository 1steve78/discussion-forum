import { and, desc, eq, ne, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { opinions, topics, type Topic, type TopicStatus } from "@/db/schema";
import type { TopicWithCount } from "@/types/database";

/**
 * Computes effective topic status, treating expired active topics as closed.
 */
export function getEffectiveTopicStatus(
  topic: Pick<Topic, "status" | "expiresAt">
): TopicStatus {
  if (topic.status === "closed") return "closed";
  if (topic.expiresAt && new Date(topic.expiresAt).getTime() <= Date.now()) {
    return "closed";
  }
  return "active";
}

/**
 * Returns true only when a topic is active and has not passed its expiration time.
 */
export function isTopicAcceptingSubmissions(
  topic: Pick<Topic, "status" | "expiresAt">
): boolean {
  return getEffectiveTopicStatus(topic) === "active";
}

function mapTopicWithCount(row: {
  topic: Topic;
  opinionCount: number;
}): TopicWithCount {
  return {
    ...row.topic,
    status: getEffectiveTopicStatus(row.topic),
    opinionCount: Number(row.opinionCount) || 0,
  };
}

/**
 * Fetches topics ordered newest-first with aggregated approved opinion counts.
 */
export async function getTopicsList(
  filter: "active" | "all" = "all"
): Promise<TopicWithCount[]> {
  if (!isDatabaseConfigured()) return [];

  const db = getDb();
  const rows = await db
    .select({
      topic: topics,
      opinionCount: sql<number>`count(${opinions.id})::int`,
    })
    .from(topics)
    .leftJoin(
      opinions,
      and(eq(opinions.topicId, topics.id), eq(opinions.isApproved, true))
    )
    .groupBy(topics.id)
    .orderBy(desc(topics.createdAt));

  const mapped = rows.map(mapTopicWithCount);
  if (filter === "active") {
    return mapped.filter((t) => t.status === "active");
  }
  return mapped;
}

/**
 * Returns the active, unexpired topic pinned as Question of the Week, or null.
 */
export async function getFeaturedQuestionOfTheWeek(): Promise<TopicWithCount | null> {
  if (!isDatabaseConfigured()) return null;

  const db = getDb();
  const rows = await db
    .select({
      topic: topics,
      opinionCount: sql<number>`count(${opinions.id})::int`,
    })
    .from(topics)
    .leftJoin(
      opinions,
      and(eq(opinions.topicId, topics.id), eq(opinions.isApproved, true))
    )
    .where(and(eq(topics.isFeatured, true), eq(topics.status, "active")))
    .groupBy(topics.id)
    .orderBy(desc(topics.createdAt))
    .limit(1);

  const first = rows[0];
  if (!first) return null;

  const mapped = mapTopicWithCount(first);
  return mapped.status === "active" ? mapped : null;
}

export interface HomeBoardData {
  qotw: TopicWithCount | null;
  activeTopics: TopicWithCount[];
  totalTopicCount: number;
  nowMs: number;
}

/**
 * Fetches featured QOTW and active topics along with a consistent server timestamp.
 */
export async function getHomeBoardData(): Promise<HomeBoardData> {
  const [qotw, allTopics] = await Promise.all([
    getFeaturedQuestionOfTheWeek(),
    getTopicsList("all"),
  ]);

  return {
    qotw,
    activeTopics: allTopics.filter((topic) => topic.status === "active"),
    totalTopicCount: allTopics.length,
    nowMs: Date.now(),
  };
}

/**
 * Fetches all topics with a consistent server timestamp for archive rendering.
 */
export async function getArchiveBoardData(): Promise<{
  topics: TopicWithCount[];
  nowMs: number;
}> {
  const allTopics = await getTopicsList("all");
  return {
    topics: allTopics,
    nowMs: Date.now(),
  };
}

/**
 * Fetches a single topic by UUID along with its approved opinion count.
 */
export async function getTopicById(
  topicId: string
): Promise<TopicWithCount | null> {
  if (!isDatabaseConfigured()) return null;

  const db = getDb();
  const rows = await db
    .select({
      topic: topics,
      opinionCount: sql<number>`count(${opinions.id})::int`,
    })
    .from(topics)
    .leftJoin(
      opinions,
      and(eq(opinions.topicId, topics.id), eq(opinions.isApproved, true))
    )
    .where(eq(topics.id, topicId))
    .groupBy(topics.id)
    .limit(1);

  return rows[0] ? mapTopicWithCount(rows[0]) : null;
}

export async function getTopicDetailSnapshot(topicId: string): Promise<{
  topic: TopicWithCount | null;
  nowMs: number;
}> {
  const topic = await getTopicById(topicId);
  return {
    topic,
    nowMs: Date.now(),
  };
}

export interface CreateTopicInput {
  title: string;
  description: string;
  isFeatured?: boolean;
  expiresAt?: string | null;
}

/**
 * Creates a new topic and atomically updates Question of the Week pinning if requested.
 */
export async function createTopic(input: CreateTopicInput): Promise<Topic> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [{ maxNumber }] = await tx
      .select({
        maxNumber: sql<number>`coalesce(max(case when ${topics.topicNumber} ~ '^[0-9]+$' then ${topics.topicNumber}::int else 0 end), 0)`,
      })
      .from(topics);

    const topicNumber = String((Number(maxNumber) || 0) + 1).padStart(2, "0");

    if (input.isFeatured) {
      await tx
        .update(topics)
        .set({ isFeatured: false })
        .where(eq(topics.isFeatured, true));
    }

    const [created] = await tx
      .insert(topics)
      .values({
        topicNumber,
        title: input.title,
        description: input.description,
        status: "active",
        isFeatured: Boolean(input.isFeatured),
        expiresAt: input.expiresAt ?? null,
      })
      .returning();

    return created;
  });
}

export interface UpdateTopicInput {
  title?: string;
  description?: string;
  status?: TopicStatus;
  isFeatured?: boolean;
  expiresAt?: string | null;
}

/**
 * Updates topic attributes and enforces single-featured QOTW atomically.
 */
export async function updateTopic(
  topicId: string,
  input: UpdateTopicInput
): Promise<Topic | null> {
  const db = getDb();

  return db.transaction(async (tx) => {
    if (input.isFeatured === true) {
      await tx
        .update(topics)
        .set({ isFeatured: false })
        .where(and(eq(topics.isFeatured, true), ne(topics.id, topicId)));
    }

    const [updated] = await tx
      .update(topics)
      .set(input)
      .where(eq(topics.id, topicId))
      .returning();

    return updated ?? null;
  });
}

/**
 * Deletes a topic and cascades to its opinions, reactions, and reports.
 */
export async function deleteTopic(topicId: string): Promise<boolean> {
  const db = getDb();
  const deleted = await db
    .delete(topics)
    .where(eq(topics.id, topicId))
    .returning({ id: topics.id });

  return deleted.length > 0;
}
