"use client";

import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import type { ReactionType } from "@/db/schema";
import { formatRelativeTime } from "@/lib/format-time";
import type { OpinionWithReactions } from "@/types/database";

const REACTION_BUTTONS: ReadonlyArray<{
  type: ReactionType;
  labelJp: string;
  labelEn: string;
}> = [
  { type: "relate", labelJp: "+1 共感 · RELATE", labelEn: "+1 RELATE" },
  { type: "real", labelJp: "! 本音 · REAL", labelEn: "! REAL" },
  { type: "deep", labelJp: "? 深い · DEEP", labelEn: "? DEEP" },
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
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";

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
          {isReported
            ? isJp
              ? "[! 通報済 / FLAGGED]"
              : "[! FLAGGED]"
            : isJp
              ? "[通報 / REPORT]"
              : "[REPORT]"}
        </button>
      </div>

      <p className="mb-4 whitespace-pre-line text-sm leading-relaxed text-phosphor sm:text-base">
        {opinion.content}
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {REACTION_BUTTONS.map((btn) => {
          const active = Boolean(userReactions[btn.type]);
          const count = opinion.reactionCounts[btn.type];
          const label = isJp ? btn.labelJp : btn.labelEn;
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
              {`[${label} · ${count}]`}
            </button>
          );
        })}
      </div>
    </article>
  );
}
