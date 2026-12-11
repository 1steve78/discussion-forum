"use client";

import type { ReactionType } from "@/db/schema";
import { formatRelativeTime } from "@/lib/format-time";
import type { OpinionWithReactions } from "@/types/database";

const REACTION_BUTTONS: ReadonlyArray<{
  type: ReactionType;
  label: string;
}> = [
  { type: "relate", label: "+1 共感 · RELATE" },
  { type: "real", label: "! 本音 · REAL" },
  { type: "deep", label: "? 深い · DEEP" },
];

interface OpinionCardProps {
  opinion: OpinionWithReactions;
  userReactions: Partial<Record<ReactionType, boolean>>;
  isReported: boolean;
  nowMs: number;
  onToggleReaction: (opinionId: string, reactionType: ReactionType) => void;
  onOpenReport: (opinionId: string, slipCode: string) => void;
}

export function OpinionCard({
  opinion,
  userReactions,
  isReported,
  nowMs,
  onToggleReaction,
  onOpenReport,
}: OpinionCardProps) {
  return (
    <article className="border border-dimborder bg-crtblack p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-forest pb-2 text-xs text-emerald">
        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-phosphor bg-crtblack px-2 py-0.5 font-bold text-phosphor">
            {opinion.authorName}
          </span>
          <span className="border border-dimborder bg-crtblack px-2 py-0.5 text-emerald">
            {opinion.slipCode}
          </span>
          <span>{"//"}</span>
          <span>{formatRelativeTime(opinion.createdAt, nowMs)}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenReport(opinion.id, opinion.slipCode)}
          className={`border px-2 py-0.5 text-[11px] font-bold uppercase ${
            isReported
              ? "border-crtred bg-crtblack text-crtred"
              : "btn-term-danger border-forest bg-crtblack text-crtamber"
          }`}
          title="Flag inappropriate content for SysOp review"
        >
          {isReported ? "[! 通報済 / FLAGGED]" : "[通報 / REPORT]"}
        </button>
      </div>

      <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-phosphor sm:text-base">
        {opinion.content}
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {REACTION_BUTTONS.map((btn) => {
          const active = Boolean(userReactions[btn.type]);
          const count = opinion.reactionCounts[btn.type];
          return (
            <button
              key={btn.type}
              type="button"
              onClick={() => onToggleReaction(opinion.id, btn.type)}
              aria-pressed={active}
              className={`btn-term border px-2.5 py-1 font-mono text-xs uppercase ${
                active
                  ? "border-phosphor bg-phosphor font-bold text-crtblack"
                  : "border-dimborder bg-crtblack text-phosphor"
              }`}
            >
              {`[${btn.label} · ${count}]`}
            </button>
          );
        })}
      </div>
    </article>
  );
}
