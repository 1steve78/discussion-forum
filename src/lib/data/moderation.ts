import { and, desc, eq, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { opinions, reports, topics } from "@/db/schema";

export interface ModerationStats {
  activeTopicCount: number;
  totalApprovedOpinions: number;
  pendingReportCount: number;
}

export interface PendingReportItem {
  reportId: string;
  opinionId: string;
  topicId: string;
  topicNumber: string;
  topicTitle: string;
  authorName: string;
  slipCode: string;
  opinionContent: string;
  isApproved: boolean;
  reason: string;
  createdAt: string;
}

export interface RecentOpinionItem {
  opinionId: string;
  topicId: string;
  topicNumber: string;
  topicTitle: string;
  authorName: string;
  slipCode: string;
  content: string;
  isApproved: boolean;
  createdAt: string;
}

export interface ModerationQueueData {
  stats: ModerationStats;
  pendingReports: PendingReportItem[];
  recentOpinions: RecentOpinionItem[];
}

/**
 * Returns the count of pending moderation reports for the SysOp header badge.
 */
export async function getPendingReportCount(): Promise<number> {
  if (!isDatabaseConfigured()) return 0;

  const db = getDb();
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reports)
    .where(eq(reports.status, "pending"));

  return Number(count) || 0;
}

/**
 * Loads SysOp moderation summary stats, pending report queue, and recent slips.
 */
export async function getModerationQueue(): Promise<ModerationQueueData> {
  if (!isDatabaseConfigured()) {
    return {
      stats: {
        activeTopicCount: 0,
        totalApprovedOpinions: 0,
        pendingReportCount: 0,
      },
      pendingReports: [],
      recentOpinions: [],
    };
  }

  const db = getDb();

  const [activeTopicRows, approvedOpinionRows, pendingReportRows, recentRows] =
    await Promise.all([
      db
        .select({
          count: sql<number>`count(*)::int`,
        })
        .from(topics)
        .where(
          and(
            eq(topics.status, "active"),
            sql`(${topics.expiresAt} is null or ${topics.expiresAt} > now())`
          )
        ),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(opinions)
        .where(eq(opinions.isApproved, true)),
      db
        .select({
          reportId: reports.id,
          opinionId: opinions.id,
          topicId: topics.id,
          topicNumber: topics.topicNumber,
          topicTitle: topics.title,
          authorName: opinions.authorName,
          slipCode: opinions.slipCode,
          opinionContent: opinions.content,
          isApproved: opinions.isApproved,
          reason: reports.reason,
          createdAt: reports.createdAt,
        })
        .from(reports)
        .innerJoin(opinions, eq(reports.opinionId, opinions.id))
        .innerJoin(topics, eq(opinions.topicId, topics.id))
        .where(eq(reports.status, "pending"))
        .orderBy(desc(reports.createdAt)),
      db
        .select({
          opinionId: opinions.id,
          topicId: topics.id,
          topicNumber: topics.topicNumber,
          topicTitle: topics.title,
          authorName: opinions.authorName,
          slipCode: opinions.slipCode,
          content: opinions.content,
          isApproved: opinions.isApproved,
          createdAt: opinions.createdAt,
        })
        .from(opinions)
        .innerJoin(topics, eq(opinions.topicId, topics.id))
        .orderBy(desc(opinions.createdAt))
        .limit(30),
    ]);

  return {
    stats: {
      activeTopicCount: Number(activeTopicRows[0]?.count) || 0,
      totalApprovedOpinions: Number(approvedOpinionRows[0]?.count) || 0,
      pendingReportCount: pendingReportRows.length,
    },
    pendingReports: pendingReportRows,
    recentOpinions: recentRows,
  };
}

export async function getModerationSnapshot(): Promise<{
  queue: ModerationQueueData;
  nowMs: number;
}> {
  const queue = await getModerationQueue();
  return {
    queue,
    nowMs: Date.now(),
  };
}

export type ModerationActionInput =
  | { action: "dismiss_report"; reportId: string }
  | { action: "approve_opinion"; opinionId: string; reportId?: string }
  | { action: "hide_opinion"; opinionId: string; reportId?: string }
  | { action: "purge_opinion"; opinionId: string; reportId?: string };

/**
 * Executes a SysOp moderation action atomically inside a database transaction.
 */
export async function applyModerationAction(
  input: ModerationActionInput
): Promise<boolean> {
  const db = getDb();

  return db.transaction(async (tx) => {
    if (input.action === "dismiss_report") {
      const updated = await tx
        .update(reports)
        .set({ status: "dismissed" })
        .where(eq(reports.id, input.reportId))
        .returning({ id: reports.id });
      return updated.length > 0;
    }

    if (input.action === "purge_opinion") {
      const deleted = await tx
        .delete(opinions)
        .where(eq(opinions.id, input.opinionId))
        .returning({ id: opinions.id });
      return deleted.length > 0;
    }

    const isApproved = input.action === "approve_opinion";
    const updatedOpinion = await tx
      .update(opinions)
      .set({ isApproved })
      .where(eq(opinions.id, input.opinionId))
      .returning({ id: opinions.id });

    if (updatedOpinion.length === 0) {
      return false;
    }

    if (input.reportId) {
      await tx
        .update(reports)
        .set({ status: isApproved ? "dismissed" : "reviewed" })
        .where(eq(reports.id, input.reportId));
    } else {
      await tx
        .update(reports)
        .set({ status: isApproved ? "dismissed" : "reviewed" })
        .where(
          and(
            eq(reports.opinionId, input.opinionId),
            eq(reports.status, "pending")
          )
        );
    }

    return true;
  });
}
