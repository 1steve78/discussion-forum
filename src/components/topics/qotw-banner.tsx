import Link from "next/link";
import { BbsText } from "@/components/bbs/preferences-provider";
import { formatExpiresLabel, formatStartedLabel } from "@/lib/format-time";
import type { TopicWithCount } from "@/types/database";

interface QotwBannerProps {
  topic: TopicWithCount;
  nowMs?: number;
}

export function QotwBanner({ topic, nowMs }: QotwBannerProps) {
  const startedLabel = formatStartedLabel(topic.createdAt, nowMs);
  const expiresLabel = formatExpiresLabel(
    topic.status,
    topic.expiresAt,
    nowMs
  );

  return (
    <section aria-label="Question of the Week" className="mb-6">
      <div className="border border-phosphor bg-crtblack p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dimborder pb-2.5">
          <span className="border border-phosphor bg-crtblack px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-phosphor">
            <BbsText
              jp="★ 今週の議題 // QUESTION OF THE WEEK ★"
              en="* QUESTION OF THE WEEK *"
            />
          </span>
          <span className="text-xs uppercase text-emerald">
            {startedLabel} {"//"} {expiresLabel}
          </span>
        </div>

        <h2 className="mb-2 font-vt text-2xl leading-tight tracking-wide text-phosphor sm:text-4xl">
          {topic.topicNumber}. {topic.title}
        </h2>

        <p className="mb-4 text-xs leading-relaxed text-emerald sm:text-sm">
          &gt; {topic.description}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-forest pt-3">
          <div className="text-xs font-bold uppercase text-phosphor sm:text-sm">
            [■] {topic.opinionCount}{" "}
            <BbsText
              jp="件の匿名記録 · RECORDS"
              en={`ANONYMOUS RECORD${topic.opinionCount === 1 ? "" : "S"} LOGGED`}
            />
          </div>
          <Link
            href={`/topics/${topic.id}`}
            className="btn-term border border-phosphor bg-phosphor px-4 py-1.5 text-xs font-bold uppercase text-crtblack sm:text-sm"
          >
            <BbsText jp="[ 入室 · ENTER -> ]" en="[ ENTER DISCUSSION -> ]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
