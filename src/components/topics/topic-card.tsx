import Link from "next/link";
import { BbsText } from "@/components/bbs/preferences-provider";
import { formatExpiresLabel, formatStartedLabel } from "@/lib/format-time";
import type { TopicWithCount } from "@/types/database";

interface TopicCardProps {
  topic: TopicWithCount;
  showExpiry?: boolean;
  nowMs?: number;
}

export function TopicCard({
  topic,
  showExpiry = false,
  nowMs,
}: TopicCardProps) {
  const isClosed = topic.status === "closed";
  const startedLabel = formatStartedLabel(topic.createdAt, nowMs);
  const expiresLabel = formatExpiresLabel(
    topic.status,
    topic.expiresAt,
    nowMs
  );

  return (
    <article
      className={`border bg-crtblack p-4 sm:p-5 ${
        isClosed ? "border-forest" : "border-dimborder"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-forest pb-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block border bg-crtblack px-2 py-0.5 text-[11px] font-bold uppercase ${
              isClosed
                ? "border-crtamber text-crtamber"
                : "border-phosphor text-phosphor"
            }`}
          >
            {isClosed ? (
              <BbsText jp="[CLOSED · 締切]" en="[CLOSED]" />
            ) : (
              <BbsText jp="[OPEN · 公開]" en="[OPEN]" />
            )}
          </span>
          {topic.isFeatured && (
            <span className="text-[11px] font-bold uppercase text-crtamber">
              <BbsText jp="[★ 注目スレッド]" en="[* FEATURED_PROMPT]" />
            </span>
          )}
        </div>

        <span className="text-xs uppercase text-emerald">
          {showExpiry ? `${startedLabel} // ${expiresLabel}` : startedLabel}
        </span>
      </div>

      <h3 className="mb-2 mt-2 font-vt text-2xl tracking-wide text-phosphor sm:text-3xl">
        {topic.topicNumber}. {topic.title}
      </h3>

      <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-emerald sm:text-sm">
        &gt; {topic.description}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-forest pt-3">
        <span className="text-xs text-phosphor sm:text-sm">
          <strong>{topic.opinionCount}</strong>{" "}
          {isClosed ? (
            <BbsText
              jp="件の保存記録 · archived"
              en={`archived slip${topic.opinionCount === 1 ? "" : "s"}`}
            />
          ) : (
            <>
              <BbsText
                jp="件の投稿 · "
                en={`anonymous opinion${topic.opinionCount === 1 ? "" : "s"} · `}
              />
              <span className="text-emerald">{startedLabel}</span>
            </>
          )}
        </span>

        <Link
          href={`/topics/${topic.id}`}
          className="btn-term border border-phosphor bg-crtblack px-3.5 py-1.5 text-xs font-bold uppercase text-phosphor"
        >
          {isClosed ? (
            <BbsText jp="[ 閲覧 · READ -> ]" en="[ READ LOGS -> ]" />
          ) : (
            <BbsText jp="[ 入室 · ENTER -> ]" en="[ ENTER DISCUSSION -> ]" />
          )}
        </Link>
      </div>
    </article>
  );
}
