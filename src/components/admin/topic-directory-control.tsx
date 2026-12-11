"use client";

import Link from "next/link";
import { useState } from "react";
import { formatExpiresLabel } from "@/lib/format-time";
import type { TopicWithCount } from "@/types/database";

interface TopicDirectoryControlProps {
  topics: TopicWithCount[];
  nowMs: number;
  busyId: string | null;
  onToggleFeatured: (topic: TopicWithCount) => void;
  onToggleStatus: (topic: TopicWithCount) => void;
  onDeleteTopic: (topicId: string) => void;
}

export function TopicDirectoryControl({
  topics,
  nowMs,
  busyId,
  onToggleFeatured,
  onToggleStatus,
  onDeleteTopic,
}: TopicDirectoryControlProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <section className="border border-dimborder bg-crtblack p-5 sm:p-6">
      <h3 className="mb-4 border-b border-forest pb-2 text-xs font-bold uppercase text-phosphor sm:text-sm">
        MESSAGE BASE DIRECTORY CONTROL ({topics.length})
      </h3>

      {topics.length === 0 ? (
        <div className="border border-dashed border-forest bg-crtblack p-6 text-center text-xs text-emerald">
          &gt; NO TOPICS BROADCASTED YET. USE THE FORM ABOVE TO PUBLISH ONE.
        </div>
      ) : (
        <div className="space-y-3">
          {topics.map((topic) => {
            const isBusy = busyId === topic.id;
            const isConfirming = confirmDeleteId === topic.id;
            const expiresLabel = formatExpiresLabel(
              topic.status,
              topic.expiresAt,
              nowMs
            );

            return (
              <div
                key={topic.id}
                className="flex flex-col justify-between gap-3 border border-dimborder bg-crtblack p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-1.5 py-0.5 text-[11px] font-bold uppercase ${
                        topic.status === "active"
                          ? "border-phosphor text-phosphor"
                          : "border-crtamber text-crtamber"
                      }`}
                    >
                      [{topic.status.toUpperCase()}]
                    </span>
                    {topic.isFeatured && (
                      <span className="text-[11px] font-bold uppercase text-phosphor">
                        [* QOTW]
                      </span>
                    )}
                    <span className="text-xs text-emerald">
                      {topic.opinionCount} logs // {expiresLabel}
                    </span>
                  </div>

                  <p className="font-vt text-xl tracking-wide text-phosphor">
                    {topic.topicNumber}. {topic.title}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href={`/topics/${topic.id}`}
                    className="btn-term border border-forest bg-crtblack px-2.5 py-1.5 text-[11px] font-bold uppercase text-emerald"
                  >
                    [VIEW]
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleFeatured(topic)}
                    className={`btn-term border px-2.5 py-1.5 text-[11px] font-bold uppercase disabled:opacity-50 ${
                      topic.isFeatured
                        ? "border-phosphor bg-phosphor text-crtblack"
                        : "border-dimborder bg-crtblack text-phosphor"
                    }`}
                  >
                    {topic.isFeatured ? "[* FEATURED]" : "[SET QOTW]"}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onToggleStatus(topic)}
                    className={`border bg-crtblack px-2.5 py-1.5 text-[11px] font-bold uppercase disabled:opacity-50 ${
                      topic.status === "active"
                        ? "btn-term-amber border-crtamber text-crtamber"
                        : "btn-term border-phosphor text-phosphor"
                    }`}
                  >
                    {topic.status === "active"
                      ? "[CLOSE TOPIC]"
                      : "[REOPEN TOPIC]"}
                  </button>

                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteTopic(topic.id);
                        }}
                        className="btn-term-danger border border-crtred bg-crtred px-2.5 py-1.5 text-[11px] font-bold uppercase text-crtblack disabled:opacity-50"
                      >
                        [CONFIRM PURGE]
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-term border border-dimborder bg-crtblack px-2 py-1.5 text-[11px] font-bold uppercase text-emerald"
                      >
                        [CANCEL]
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(topic.id)}
                      className="btn-term-danger border border-crtred bg-crtblack px-2.5 py-1.5 text-[11px] font-bold uppercase text-crtred disabled:opacity-50"
                    >
                      [PURGE]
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
