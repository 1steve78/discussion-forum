import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  opinions,
  reactions,
  reports,
  topicHandles,
  topics,
  type ReactionType,
} from "@/db/schema";
import { isTopicAcceptingSubmissions } from "@/lib/data/topics";
import { generateAnonSlipCode } from "@/lib/sanitize";
import type { OpinionWithReactions, ReactionCounts } from "@/types/database";

function emptyReactionCounts(): ReactionCounts {
  return {
    relate: 0,
    real: 0,
    deep: 0,
  };
}

function getPgErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const direct = (error as { code?: string; cause?: { code?: string } }).code;
  if (direct) return direct;
  return (error as { cause?: { code?: string } }).cause?.code;
}

function getPgConstraintName(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const e = error as {
    constraint_name?: string;
    constraint?: string;
    cause?: { constraint_name?: string; constraint?: string };
  };
  return (
    e.constraint_name ??
    e.constraint ??
    e.cause?.constraint_name ??
    e.cause?.constraint
  );
}

/**
 * Returns the caller's locked uniform handle for a specific topic, if already claimed.
 */
export async function getLockedHandleForTopic(
  topicId: string,
  anonymousToken: string
): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;

  const db = getDb();
  const [row] = await db
    .select({ authorName: topicHandles.authorName })
    .from(topicHandles)
    .where(
      and(
        eq(topicHandles.topicId, topicId),
        eq(topicHandles.anonymousToken, anonymousToken)
      )
    )
    .limit(1);

  return row?.authorName ?? null;
}

/**
 * Loads approved opinions for a topic in LIFO order with aggregated reaction counts.
 */
export async function getApprovedOpinionsForTopic(
  topicId: string,
  viewerToken?: string
): Promise<OpinionWithReactions[]> {
  if (!isDatabaseConfigured()) return [];

  const db = getDb();
  const opinionRows = await db
    .select()
    .from(opinions)
    .where(and(eq(opinions.topicId, topicId), eq(opinions.isApproved, true)))
    .orderBy(desc(opinions.createdAt));

  if (opinionRows.length === 0) {
    return [];
  }

  const opinionIds = opinionRows.map((op) => op.id);

  const countRows = await db
    .select({
      opinionId: reactions.opinionId,
      reactionType: reactions.reactionType,
      count: sql<number>`count(*)::int`,
    })
    .from(reactions)
    .where(inArray(reactions.opinionId, opinionIds))
    .groupBy(reactions.opinionId, reactions.reactionType);

  const countsMap = new Map<string, ReactionCounts>();
  for (const row of countRows) {
    const current = countsMap.get(row.opinionId) ?? emptyReactionCounts();
    current[row.reactionType] = Number(row.count) || 0;
    countsMap.set(row.opinionId, current);
  }

  const viewerMap = new Map<string, ReactionType[]>();
  if (viewerToken) {
    const viewerRows = await db
      .select({
        opinionId: reactions.opinionId,
        reactionType: reactions.reactionType,
      })
      .from(reactions)
      .where(
        and(
          inArray(reactions.opinionId, opinionIds),
          eq(reactions.anonymousToken, viewerToken)
        )
      );

    for (const row of viewerRows) {
      const list = viewerMap.get(row.opinionId) ?? [];
      list.push(row.reactionType);
      viewerMap.set(row.opinionId, list);
    }
  }

  return opinionRows.map((op) => ({
    ...op,
    reactionCounts: countsMap.get(op.id) ?? emptyReactionCounts(),
    viewerReactions: viewerMap.get(op.id) ?? [],
  }));
}

export interface CreateOpinionInput {
  authorName: string;
  anonymousToken: string;
  content: string;
}

export type CreateOpinionResult =
  | { ok: true; opinion: OpinionWithReactions; lockedHandle: string }
  | { ok: false; code: "NOT_FOUND" | "TOPIC_CLOSED" | "HANDLE_TAKEN" };

/**
 * Publishes an anonymous opinion slip and locks the caller's chosen handle
 * so it stays uniform across all messages by that caller in this topic.
 */
export async function createOpinionForTopic(
  topicId: string,
  input: CreateOpinionInput
): Promise<CreateOpinionResult> {
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      const [topic] = await tx
        .select({
          id: topics.id,
          status: topics.status,
          expiresAt: topics.expiresAt,
        })
        .from(topics)
        .where(eq(topics.id, topicId))
        .limit(1);

      if (!topic) {
        return { ok: false, code: "NOT_FOUND" };
      }

      if (!isTopicAcceptingSubmissions(topic)) {
        return { ok: false, code: "TOPIC_CLOSED" };
      }

      const [existingTokenHandle] = await tx
        .select({ authorName: topicHandles.authorName })
        .from(topicHandles)
        .where(
          and(
            eq(topicHandles.topicId, topicId),
            eq(topicHandles.anonymousToken, input.anonymousToken)
          )
        )
        .limit(1);

      let effectiveAuthorName: string;

      if (existingTokenHandle) {
        effectiveAuthorName = existingTokenHandle.authorName;
      } else {
        const [takenByAnother] = await tx
          .select({ id: topicHandles.id })
          .from(topicHandles)
          .where(
            and(
              eq(topicHandles.topicId, topicId),
              sql`lower(${topicHandles.authorName}) = lower(${input.authorName})`
            )
          )
          .limit(1);

        if (takenByAnother) {
          return { ok: false, code: "HANDLE_TAKEN" };
        }

        await tx.insert(topicHandles).values({
          topicId,
          anonymousToken: input.anonymousToken,
          authorName: input.authorName,
        });

        effectiveAuthorName = input.authorName;
      }

      const [created] = await tx
        .insert(opinions)
        .values({
          topicId,
          authorName: effectiveAuthorName,
          slipCode: generateAnonSlipCode(),
          content: input.content,
          isApproved: true,
        })
        .returning();

      return {
        ok: true,
        lockedHandle: effectiveAuthorName,
        opinion: {
          ...created,
          reactionCounts: emptyReactionCounts(),
          viewerReactions: [],
        },
      };
    });
  } catch (error) {
    if (getPgErrorCode(error) === "23505") {
      const constraint = getPgConstraintName(error);
      if (constraint === "topic_handles_topic_name_unique") {
        return { ok: false, code: "HANDLE_TAKEN" };
      }
    }
    throw error;
  }
}

export type ToggleReactionResult =
  | { ok: true; active: boolean; reactionCounts: ReactionCounts }
  | { ok: false; code: "NOT_FOUND" };

/**
 * Toggles a single reaction type for an opinion/anonymous_token pair and returns updated totals.
 */
export async function toggleOpinionReaction(
  opinionId: string,
  reactionType: ReactionType,
  anonymousToken: string
): Promise<ToggleReactionResult> {
  const db = getDb();

  const [target] = await db
    .select({ id: opinions.id, isApproved: opinions.isApproved })
    .from(opinions)
    .where(eq(opinions.id, opinionId))
    .limit(1);

  if (!target || !target.isApproved) {
    return { ok: false, code: "NOT_FOUND" };
  }

  const active = await db.transaction(async (tx) => {
    const removed = await tx
      .delete(reactions)
      .where(
        and(
          eq(reactions.opinionId, opinionId),
          eq(reactions.reactionType, reactionType),
          eq(reactions.anonymousToken, anonymousToken)
        )
      )
      .returning({ id: reactions.id });

    if (removed.length > 0) {
      return false;
    }

    await tx
      .insert(reactions)
      .values({
        opinionId,
        reactionType,
        anonymousToken,
      })
      .onConflictDoNothing();

    return true;
  });

  const rows = await db
    .select({
      reactionType: reactions.reactionType,
      count: sql<number>`count(*)::int`,
    })
    .from(reactions)
    .where(eq(reactions.opinionId, opinionId))
    .groupBy(reactions.reactionType);

  const reactionCounts = emptyReactionCounts();
  for (const row of rows) {
    reactionCounts[row.reactionType] = Number(row.count) || 0;
  }

  return { ok: true, active, reactionCounts };
}

export type CreateReportResult =
  | { ok: true; alreadyReported: boolean }
  | { ok: false; code: "NOT_FOUND" };

/**
 * Records a moderation flag on an approved opinion, deduplicating pending flags per token.
 */
export async function createOpinionReport(
  opinionId: string,
  reason: string,
  anonymousToken?: string
): Promise<CreateReportResult> {
  const db = getDb();

  const [target] = await db
    .select({ id: opinions.id, isApproved: opinions.isApproved })
    .from(opinions)
    .where(eq(opinions.id, opinionId))
    .limit(1);

  if (!target || !target.isApproved) {
    return { ok: false, code: "NOT_FOUND" };
  }

  if (anonymousToken) {
    const existing = await db
      .select({ id: reports.id })
      .from(reports)
      .where(
        and(
          eq(reports.opinionId, opinionId),
          eq(reports.anonymousToken, anonymousToken),
          eq(reports.status, "pending")
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return { ok: true, alreadyReported: true };
    }
  }

  await db.insert(reports).values({
    opinionId,
    reason,
    anonymousToken: anonymousToken ?? null,
    status: "pending",
  });

  return { ok: true, alreadyReported: false };
}
