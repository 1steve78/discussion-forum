"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";
import { OpinionCard } from "@/components/opinions/opinion-card";
import { OpinionComposer } from "@/components/opinions/opinion-composer";
import { ReportSlipModal } from "@/components/opinions/report-slip-modal";
import type { ReactionType } from "@/db/schema";
import {
  getOrCreateAnonymousToken,
  LAST_HANDLE_STORAGE_KEY,
  REPORTED_OPINIONS_STORAGE_KEY,
  TOPIC_HANDLES_STORAGE_KEY,
  USER_REACTIONS_STORAGE_KEY,
} from "@/lib/anonymous-token";
import type { OpinionWithReactions, ReactionCounts } from "@/types/database";

type UserReactionsMap = Record<string, Partial<Record<ReactionType, boolean>>>;
type TopicHandlesMap = Record<string, string>;

const STORAGE_SYNC_EVENT = "tcr-client-records-sync";
const EMPTY_REACTIONS: UserReactionsMap = {};
const EMPTY_REPORTED: string[] = [];
const EMPTY_HANDLES: TopicHandlesMap = {};

let cachedReactionsRaw: string | null = null;
let cachedReactionsParsed: UserReactionsMap = EMPTY_REACTIONS;

let cachedReportedRaw: string | null = null;
let cachedReportedParsed: string[] = EMPTY_REPORTED;

let cachedHandlesRaw: string | null = null;
let cachedHandlesParsed: TopicHandlesMap = EMPTY_HANDLES;

function subscribeClientStorage(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(STORAGE_SYNC_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(STORAGE_SYNC_EVENT, onStoreChange);
  };
}

function getReactionsSnapshot(): UserReactionsMap {
  const raw = window.localStorage.getItem(USER_REACTIONS_STORAGE_KEY);
  if (raw === cachedReactionsRaw) return cachedReactionsParsed;
  cachedReactionsRaw = raw;
  if (!raw) {
    cachedReactionsParsed = EMPTY_REACTIONS;
    return cachedReactionsParsed;
  }
  try {
    cachedReactionsParsed = JSON.parse(raw) as UserReactionsMap;
  } catch {
    cachedReactionsParsed = EMPTY_REACTIONS;
  }
  return cachedReactionsParsed;
}

function getReportedSnapshot(): string[] {
  const raw = window.localStorage.getItem(REPORTED_OPINIONS_STORAGE_KEY);
  if (raw === cachedReportedRaw) return cachedReportedParsed;
  cachedReportedRaw = raw;
  if (!raw) {
    cachedReportedParsed = EMPTY_REPORTED;
    return cachedReportedParsed;
  }
  try {
    const parsed = JSON.parse(raw);
    cachedReportedParsed = Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    cachedReportedParsed = EMPTY_REPORTED;
  }
  return cachedReportedParsed;
}

function getHandlesSnapshot(): TopicHandlesMap {
  const raw = window.localStorage.getItem(TOPIC_HANDLES_STORAGE_KEY);
  if (raw === cachedHandlesRaw) return cachedHandlesParsed;
  cachedHandlesRaw = raw;
  if (!raw) {
    cachedHandlesParsed = EMPTY_HANDLES;
    return cachedHandlesParsed;
  }
  try {
    const parsed = JSON.parse(raw);
    cachedHandlesParsed =
      parsed && typeof parsed === "object" ? (parsed as TopicHandlesMap) : {};
  } catch {
    cachedHandlesParsed = EMPTY_HANDLES;
  }
  return cachedHandlesParsed;
}

function getLastHandleSnapshot(): string {
  return window.localStorage.getItem(LAST_HANDLE_STORAGE_KEY) ?? "";
}

function setTopicHandleStored(topicId: string, handle: string): void {
  const current = { ...getHandlesSnapshot() };
  current[topicId] = handle;
  window.localStorage.setItem(
    TOPIC_HANDLES_STORAGE_KEY,
    JSON.stringify(current)
  );
  window.localStorage.setItem(LAST_HANDLE_STORAGE_KEY, handle);
  window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
}

function setReactionStored(
  opinionId: string,
  reactionType: ReactionType,
  active: boolean
): void {
  const current = { ...getReactionsSnapshot() };
  const entry = { ...(current[opinionId] ?? {}) };
  if (active) {
    entry[reactionType] = true;
  } else {
    delete entry[reactionType];
  }
  current[opinionId] = entry;
  window.localStorage.setItem(
    USER_REACTIONS_STORAGE_KEY,
    JSON.stringify(current)
  );
  window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
}

function addReportedStored(opinionId: string): void {
  const current = getReportedSnapshot();
  if (current.includes(opinionId)) return;
  window.localStorage.setItem(
    REPORTED_OPINIONS_STORAGE_KEY,
    JSON.stringify([...current, opinionId])
  );
  window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
}

interface TopicThreadProps {
  topicId: string;
  isClosed: boolean;
  initialOpinions: OpinionWithReactions[];
  nowMs: number;
}

export function TopicThread({
  topicId,
  isClosed,
  initialOpinions,
  nowMs,
}: TopicThreadProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";
  const [opinions, setOpinions] =
    useState<OpinionWithReactions[]>(initialOpinions);
  const [reportTarget, setReportTarget] = useState<{
    opinionId: string;
    slipCode: string;
  } | null>(null);
  const [reportSubmitting, setReportSubmitting] = useState(false);

  const userReactions = useSyncExternalStore(
    subscribeClientStorage,
    getReactionsSnapshot,
    () => EMPTY_REACTIONS
  );

  const reportedIds = useSyncExternalStore(
    subscribeClientStorage,
    getReportedSnapshot,
    () => EMPTY_REPORTED
  );

  const topicHandles = useSyncExternalStore(
    subscribeClientStorage,
    getHandlesSnapshot,
    () => EMPTY_HANDLES
  );

  const lastHandle = useSyncExternalStore(
    subscribeClientStorage,
    getLastHandleSnapshot,
    () => ""
  );

  const lockedHandle = topicHandles[topicId] ?? null;

  const handleOpinionCreated = (
    newOpinion: OpinionWithReactions,
    resolvedHandle: string
  ) => {
    setTopicHandleStored(topicId, resolvedHandle);
    setOpinions((prev) => [newOpinion, ...prev]);
    router.refresh();
  };

  const handleToggleReaction = async (
    opinionId: string,
    reactionType: ReactionType
  ) => {
    const anonymousToken = getOrCreateAnonymousToken();
    const wasActive = Boolean(userReactions[opinionId]?.[reactionType]);
    const nextActive = !wasActive;

    setReactionStored(opinionId, reactionType, nextActive);
    setOpinions((prev) =>
      prev.map((op) => {
        if (op.id !== opinionId) return op;
        const delta = nextActive ? 1 : -1;
        return {
          ...op,
          reactionCounts: {
            ...op.reactionCounts,
            [reactionType]: Math.max(0, op.reactionCounts[reactionType] + delta),
          },
        };
      })
    );

    try {
      const response = await fetch(`/api/opinions/${opinionId}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reactionType, anonymousToken }),
      });

      const payload = (await response.json().catch(() => null)) as {
        active?: boolean;
        reactionCounts?: ReactionCounts;
        error?: string;
      } | null;

      if (!response.ok || !payload?.reactionCounts) {
        throw new Error(payload?.error ?? "Unable to record reaction.");
      }

      setReactionStored(opinionId, reactionType, Boolean(payload.active));
      setOpinions((prev) =>
        prev.map((op) =>
          op.id === opinionId
            ? { ...op, reactionCounts: payload.reactionCounts! }
            : op
        )
      );
    } catch (error) {
      setReactionStored(opinionId, reactionType, wasActive);
      setOpinions((prev) =>
        prev.map((op) => {
          if (op.id !== opinionId) return op;
          const revertDelta = wasActive ? 1 : -1;
          return {
            ...op,
            reactionCounts: {
              ...op.reactionCounts,
              [reactionType]: Math.max(
                0,
                op.reactionCounts[reactionType] + revertDelta
              ),
            },
          };
        })
      );
      showToast(
        error instanceof Error ? error.message : "Failed to toggle reaction.",
        "error"
      );
    }
  };

  const handleReportSubmit = async (opinionId: string, reason: string) => {
    if (reportSubmitting) return;
    setReportSubmitting(true);

    try {
      const anonymousToken = getOrCreateAnonymousToken();
      const response = await fetch(`/api/opinions/${opinionId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, anonymousToken }),
      });

      const payload = (await response.json().catch(() => null)) as {
        alreadyReported?: boolean;
        error?: string;
      } | null;

      if (!response.ok) {
        showToast(
          payload?.error ?? "Failed to transmit report packet.",
          "error"
        );
        return;
      }

      addReportedStored(opinionId);
      setReportTarget(null);
      if (payload?.alreadyReported) {
        showToast(
          "Record already flagged in SysOp moderation queue.",
          "info"
        );
      } else {
        showToast("Report packet routed to SysOp console.", "success");
      }
    } catch {
      showToast("Network error while routing report.", "error");
    } finally {
      setReportSubmitting(false);
    }
  };

  return (
    <>
      <ReportSlipModal
        target={reportTarget}
        submitting={reportSubmitting}
        onClose={() => setReportTarget(null)}
        onSubmit={handleReportSubmit}
      />

      <OpinionComposer
        key={lastHandle || lockedHandle || "default"}
        topicId={topicId}
        isClosed={isClosed}
        lockedHandle={lockedHandle}
        defaultHandle={lockedHandle ?? lastHandle}
        onOpinionCreated={handleOpinionCreated}
      />

      <div className="mb-4 flex items-center justify-between border-b border-phosphor pb-2">
        <h3 className="text-xs font-bold uppercase text-phosphor sm:text-sm">
          {isJp
            ? `■ 投稿一覧 · LOGGED TRANSMISSIONS (${opinions.length})`
            : `LOGGED TRANSMISSIONS (${opinions.length})`}
        </h3>
        <span className="hidden text-xs uppercase text-emerald sm:inline">
          {isJp ? "順: 新着 (LIFO)" : "ORDER: LIFO (NEWEST)"}
        </span>
      </div>

      {opinions.length === 0 ? (
        <div className="border border-dashed border-dimborder bg-crtblack p-8 text-center">
          <p className="text-sm text-emerald">
            {isJp
              ? "> 書き込みはまだありません。最初の投稿を残してください。"
              : "> EMPTY MESSAGE BUFFER. BE THE FIRST TO TRANSMIT."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {opinions.map((opinion) => (
            <OpinionCard
              key={opinion.id}
              opinion={opinion}
              userReactions={userReactions[opinion.id] ?? {}}
              isReported={reportedIds.includes(opinion.id)}
              nowMs={nowMs}
              onToggleReaction={handleToggleReaction}
              onOpenReport={(id, slipCode) =>
                setReportTarget({ opinionId: id, slipCode })
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
