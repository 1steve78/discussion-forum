"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BroadcastTopicForm } from "@/components/admin/broadcast-topic-form";
import { ModerationQueuePanel } from "@/components/admin/moderation-queue-panel";
import { TopicDirectoryControl } from "@/components/admin/topic-directory-control";
import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";
import type { Topic } from "@/db/schema";
import type { ModerationQueueData } from "@/lib/data/moderation";
import type { TopicWithCount } from "@/types/database";

interface AdminConsoleProps {
  initialTopics: TopicWithCount[];
  initialQueue: ModerationQueueData;
  nowMs: number;
}

export function AdminConsole({
  initialTopics,
  initialQueue,
  nowMs,
}: AdminConsoleProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";
  const [topics, setTopics] = useState<TopicWithCount[]>(initialTopics);
  const [queue, setQueue] = useState<ModerationQueueData>(initialQueue);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const activeThreadCount = topics.filter((t) => t.status === "active").length;
  const totalLoggedSlips = topics.reduce((sum, t) => sum + t.opinionCount, 0);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/admin/session", { method: "DELETE" });
      showToast("SysOp session terminated.", "info");
      router.refresh();
    } catch {
      showToast("Error terminating SysOp session.", "error");
    } finally {
      setLoggingOut(false);
    }
  };

  const handleTopicCreated = (created: Topic) => {
    setTopics((prev) => {
      const normalized = created.isFeatured
        ? prev.map((t) => ({ ...t, isFeatured: false }))
        : prev;
      return [{ ...created, opinionCount: 0 }, ...normalized];
    });
  };

  const handleToggleFeatured = async (target: TopicWithCount) => {
    setBusyId(target.id);
    const nextFeatured = !target.isFeatured;
    try {
      const response = await fetch(`/api/topics/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: nextFeatured }),
      });

      const payload = (await response.json().catch(() => null)) as {
        topic?: Topic;
        error?: string;
      } | null;

      if (!response.ok || !payload?.topic) {
        showToast(payload?.error ?? "Unable to update QOTW status.", "error");
        return;
      }

      setTopics((prev) =>
        prev.map((item) => {
          if (item.id === target.id) {
            return { ...item, isFeatured: payload.topic!.isFeatured };
          }
          return nextFeatured ? { ...item, isFeatured: false } : item;
        })
      );
      showToast(
        nextFeatured
          ? `Topic ${target.topicNumber} pinned as Question of the Week.`
          : `Topic ${target.topicNumber} unpinned from Question of the Week.`,
        "success"
      );
      router.refresh();
    } catch {
      showToast("Network error updating featured status.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (target: TopicWithCount) => {
    setBusyId(target.id);
    const nextStatus = target.status === "active" ? "closed" : "active";
    const isExpired =
      target.expiresAt !== null && new Date(target.expiresAt).getTime() <= nowMs;

    const patchBody: { status: "active" | "closed"; expiresAt?: null } = {
      status: nextStatus,
    };
    if (nextStatus === "active" && isExpired) {
      patchBody.expiresAt = null;
    }

    try {
      const response = await fetch(`/api/topics/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody),
      });

      const payload = (await response.json().catch(() => null)) as {
        topic?: Topic;
        error?: string;
      } | null;

      if (!response.ok || !payload?.topic) {
        showToast(payload?.error ?? "Unable to toggle topic state.", "error");
        return;
      }

      setTopics((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? {
                ...item,
                status: nextStatus,
                expiresAt: payload.topic!.expiresAt,
              }
            : item
        )
      );
      showToast(
        `Topic ${target.topicNumber} set to [${nextStatus.toUpperCase()}].`,
        "info"
      );
      router.refresh();
    } catch {
      showToast("Network error toggling topic status.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    setBusyId(topicId);
    try {
      const response = await fetch(`/api/topics/${topicId}`, {
        method: "DELETE",
      });

      const payload = (await response.json().catch(() => null)) as {
        deleted?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.deleted) {
        showToast(payload?.error ?? "Failed to purge topic.", "error");
        return;
      }

      setTopics((prev) => prev.filter((item) => item.id !== topicId));
      showToast("Topic and associated records purged.", "success");
      router.refresh();
    } catch {
      showToast("Network error purging topic.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* SysOp Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-phosphor pb-3">
        <div>
          <span className="text-xs font-bold uppercase text-phosphor">
            {isJp
              ? "● 管理者認証済 · ROOT SESSION ACTIVE"
              : "● ROOT SESSION ACTIVE (SYSOP)"}
          </span>
          <h2 className="font-vt text-3xl uppercase tracking-wider text-phosphor">
            {isJp
              ? "■ 管理室 · SYSOP CONTROL CONSOLE"
              : "SYSOP CONTROL & MODERATION CONSOLE"}
          </h2>
        </div>

        <button
          type="button"
          disabled={loggingOut}
          onClick={handleLogout}
          className="btn-term-amber border border-crtamber bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-crtamber disabled:opacity-60"
        >
          {loggingOut
            ? isJp
              ? "[ 施錠中... ]"
              : "[ LOCKING... ]"
            : isJp
              ? "[ 施錠 · LOCK CONSOLE ]"
              : "[ LOCK CONSOLE ]"}
        </button>
      </div>

      {/* Sub-Route Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin"
          className="btn-term border border-phosphor bg-phosphor px-3 py-1.5 text-xs font-bold uppercase text-crtblack"
        >
          [ CONSOLE OVERVIEW ]
        </Link>
        <Link
          href="/admin/topics/new"
          className="btn-term border border-dimborder bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-phosphor"
        >
          [ + NEW TOPIC PAGE ]
        </Link>
        <Link
          href="/admin/moderation"
          className={`border bg-crtblack px-3 py-1.5 text-xs font-bold uppercase ${
            queue.stats.pendingReportCount > 0
              ? "btn-term-danger border-crtred text-crtred"
              : "btn-term border-dimborder text-phosphor"
          }`}
        >
          {`[ MODERATION QUEUE (${queue.stats.pendingReportCount}) ]`}
        </Link>
      </div>

      {/* Stats Overview Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-dimborder bg-crtblack p-4">
          <span className="block text-xs uppercase text-emerald">
            ACTIVE THREADS
          </span>
          <span className="font-vt text-4xl text-phosphor">
            {activeThreadCount}
          </span>
        </div>

        <div className="border border-dimborder bg-crtblack p-4">
          <span className="block text-xs uppercase text-emerald">
            TOTAL LOGGED SLIPS
          </span>
          <span className="font-vt text-4xl text-phosphor">
            {totalLoggedSlips}
          </span>
        </div>

        <div
          className={`border bg-crtblack p-4 ${
            queue.stats.pendingReportCount > 0
              ? "border-crtred"
              : "border-dimborder"
          }`}
        >
          <span className="block text-xs uppercase text-emerald">
            FLAGGED REPORTS
          </span>
          <span
            className={`font-vt text-4xl ${
              queue.stats.pendingReportCount > 0
                ? "text-crtred"
                : "text-phosphor"
            }`}
          >
            {queue.stats.pendingReportCount}
          </span>
        </div>
      </div>

      <BroadcastTopicForm onTopicCreated={handleTopicCreated} />

      <ModerationQueuePanel
        initialQueue={queue}
        nowMs={nowMs}
        onQueueChange={setQueue}
        showDedicatedLink
      />

      <TopicDirectoryControl
        topics={topics}
        nowMs={nowMs}
        busyId={busyId}
        onToggleFeatured={handleToggleFeatured}
        onToggleStatus={handleToggleStatus}
        onDeleteTopic={handleDeleteTopic}
      />
    </div>
  );
}
