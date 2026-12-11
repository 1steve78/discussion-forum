"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBbsToast } from "@/components/bbs/toast-provider";
import type { ModerationQueueData } from "@/lib/data/moderation";
import { formatRelativeTime } from "@/lib/format-time";

type ModerationTab = "reports" | "recent";

interface ModerationQueuePanelProps {
  initialQueue: ModerationQueueData;
  nowMs: number;
  onQueueChange?: (queue: ModerationQueueData) => void;
  showDedicatedLink?: boolean;
}

export function ModerationQueuePanel({
  initialQueue,
  nowMs,
  onQueueChange,
  showDedicatedLink = false,
}: ModerationQueuePanelProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const [queue, setQueue] = useState<ModerationQueueData>(initialQueue);
  const [activeTab, setActiveTab] = useState<ModerationTab>("reports");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmPurgeId, setConfirmPurgeId] = useState<string | null>(null);

  const runAction = async (
    key: string,
    body:
      | { action: "dismiss_report"; reportId: string }
      | { action: "approve_opinion"; opinionId: string; reportId?: string }
      | { action: "hide_opinion"; opinionId: string; reportId?: string }
      | { action: "purge_opinion"; opinionId: string; reportId?: string },
    successMessage: string,
    toastType: "success" | "info" = "success"
  ) => {
    setBusyKey(key);
    try {
      const response = await fetch("/api/admin/moderation", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        queue?: ModerationQueueData;
        error?: string;
      } | null;

      if (!response.ok || !payload?.queue) {
        showToast(payload?.error ?? "Moderation action failed.", "error");
        return;
      }

      setQueue(payload.queue);
      onQueueChange?.(payload.queue);
      showToast(successMessage, toastType);
      router.refresh();
    } catch {
      showToast("Network error executing moderation action.", "error");
    } finally {
      setBusyKey(null);
      setConfirmPurgeId(null);
    }
  };

  const tabClass = (tab: ModerationTab) =>
    `btn-term border px-3 py-1.5 text-xs font-bold uppercase ${
      activeTab === tab
        ? "border-phosphor bg-phosphor text-crtblack"
        : "border-dimborder bg-crtblack text-phosphor"
    }`;

  return (
    <section className="border border-dimborder bg-crtblack p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-forest pb-2.5">
        <div>
          <h3 className="text-xs font-bold uppercase text-phosphor sm:text-sm">
            MODERATION &amp; FLAGGED QUEUE ({queue.pendingReports.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase text-emerald">SYSOP_REVIEW</span>
          {showDedicatedLink && (
            <Link
              href="/admin/moderation"
              className="btn-term border border-dimborder bg-crtblack px-2.5 py-1 text-[11px] font-bold uppercase text-phosphor"
            >
              [ FULL VIEW -&gt; ]
            </Link>
          )}
        </div>
      </div>

      {/* Queue View Selector */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("reports")}
          className={tabClass("reports")}
        >
          {`[ FLAGGED REPORTS (${queue.pendingReports.length}) ]`}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("recent")}
          className={tabClass("recent")}
        >
          {`[ RECENT SLIPS (${queue.recentOpinions.length}) ]`}
        </button>
      </div>

      {activeTab === "reports" ? (
        queue.pendingReports.length === 0 ? (
          <div className="border border-dashed border-forest bg-crtblack p-6 text-center text-xs text-emerald">
            [✓] MODERATION QUEUE EMPTY — ZERO FLAGGED RECORDS
          </div>
        ) : (
          <div className="space-y-3">
            {queue.pendingReports.map((rep) => {
              const isBusy = busyKey === rep.reportId;
              const isConfirmingPurge = confirmPurgeId === rep.reportId;

              return (
                <div
                  key={rep.reportId}
                  className="border border-crtred bg-crtblack p-4"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold uppercase text-crtred">
                      [!] FLAGGED: {rep.authorName} ({rep.slipCode}) {"//"}{" "}
                      {rep.reason}
                    </span>
                    <span className="text-crtamber">
                      {formatRelativeTime(rep.createdAt, nowMs)}
                    </span>
                  </div>

                  <div className="mb-2 text-[11px] uppercase text-emerald">
                    THREAD:{" "}
                    <Link
                      href={`/topics/${rep.topicId}`}
                      className="underline hover:text-phosphor"
                    >
                      {rep.topicNumber}. {rep.topicTitle}
                    </Link>
                  </div>

                  <p className="mb-3 whitespace-pre-line border border-forest bg-crtblack p-3 text-xs text-phosphor sm:text-sm">
                    {rep.opinionContent}
                  </p>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          rep.reportId,
                          rep.isApproved
                            ? { action: "dismiss_report", reportId: rep.reportId }
                            : {
                                action: "approve_opinion",
                                opinionId: rep.opinionId,
                                reportId: rep.reportId,
                              },
                          "Flag cleared. Record remains active.",
                          "info"
                        )
                      }
                      className="btn-term border border-phosphor bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-phosphor disabled:opacity-50"
                    >
                      [✓ APPROVE / CLEAR FLAG]
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        runAction(
                          rep.reportId,
                          {
                            action: "hide_opinion",
                            opinionId: rep.opinionId,
                            reportId: rep.reportId,
                          },
                          "Record hidden from public message base.",
                          "info"
                        )
                      }
                      className="btn-term-amber border border-crtamber bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-crtamber disabled:opacity-50"
                    >
                      [HIDE SLIP]
                    </button>

                    {isConfirmingPurge ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAction(
                              rep.reportId,
                              {
                                action: "purge_opinion",
                                opinionId: rep.opinionId,
                                reportId: rep.reportId,
                              },
                              "Anonymous record purged from message base.",
                              "success"
                            )
                          }
                          className="btn-term-danger border border-crtred bg-crtred px-3 py-1.5 text-xs font-bold uppercase text-crtblack disabled:opacity-50"
                        >
                          [CONFIRM PURGE]
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmPurgeId(null)}
                          className="btn-term border border-dimborder bg-crtblack px-2.5 py-1.5 text-xs font-bold uppercase text-emerald"
                        >
                          [CANCEL]
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmPurgeId(rep.reportId)}
                        className="btn-term-danger border border-crtred bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-crtred disabled:opacity-50"
                      >
                        [✕ PURGE / DELETE SLIP]
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : queue.recentOpinions.length === 0 ? (
        <div className="border border-dashed border-forest bg-crtblack p-6 text-center text-xs text-emerald">
          &gt; NO LOGGED TRANSMISSIONS IN MESSAGE BASE.
        </div>
      ) : (
        <div className="space-y-3">
          {queue.recentOpinions.map((op) => {
            const isBusy = busyKey === op.opinionId;
            const isConfirmingPurge = confirmPurgeId === op.opinionId;

            return (
              <div
                key={op.opinionId}
                className={`border bg-crtblack p-4 ${
                  op.isApproved ? "border-dimborder" : "border-crtamber"
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-1.5 py-0.5 text-[11px] font-bold uppercase ${
                        op.isApproved
                          ? "border-phosphor text-phosphor"
                          : "border-crtamber text-crtamber"
                      }`}
                    >
                      {op.isApproved ? "[VISIBLE]" : "[HIDDEN]"}
                    </span>
                    <span className="border border-phosphor px-1.5 py-0.5 font-bold text-phosphor">
                      {op.authorName}
                    </span>
                    <span className="text-emerald">{op.slipCode}</span>
                  </div>
                  <span className="text-emerald">
                    {formatRelativeTime(op.createdAt, nowMs)}
                  </span>
                </div>

                <div className="mb-2 text-[11px] uppercase text-emerald">
                  THREAD:{" "}
                  <Link
                    href={`/topics/${op.topicId}`}
                    className="underline hover:text-phosphor"
                  >
                    {op.topicNumber}. {op.topicTitle}
                  </Link>
                </div>

                <p className="mb-3 whitespace-pre-line border border-forest bg-crtblack p-3 text-xs text-phosphor sm:text-sm">
                  {op.content}
                </p>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      runAction(
                        op.opinionId,
                        {
                          action: op.isApproved
                            ? "hide_opinion"
                            : "approve_opinion",
                          opinionId: op.opinionId,
                        },
                        op.isApproved
                          ? "Record hidden from public view."
                          : "Record restored to public view.",
                        "info"
                      )
                    }
                    className={`border bg-crtblack px-3 py-1.5 text-xs font-bold uppercase disabled:opacity-50 ${
                      op.isApproved
                        ? "btn-term-amber border-crtamber text-crtamber"
                        : "btn-term border-phosphor text-phosphor"
                    }`}
                  >
                    {op.isApproved ? "[HIDE SLIP]" : "[RESTORE / APPROVE]"}
                  </button>

                  {isConfirmingPurge ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          runAction(
                            op.opinionId,
                            {
                              action: "purge_opinion",
                              opinionId: op.opinionId,
                            },
                            "Anonymous record purged permanently.",
                            "success"
                          )
                        }
                        className="btn-term-danger border border-crtred bg-crtred px-3 py-1.5 text-xs font-bold uppercase text-crtblack disabled:opacity-50"
                      >
                        [CONFIRM PURGE]
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmPurgeId(null)}
                        className="btn-term border border-dimborder bg-crtblack px-2.5 py-1.5 text-xs font-bold uppercase text-emerald"
                      >
                        [CANCEL]
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmPurgeId(op.opinionId)}
                      className="btn-term-danger border border-crtred bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-crtred disabled:opacity-50"
                    >
                      [✕ PURGE]
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
