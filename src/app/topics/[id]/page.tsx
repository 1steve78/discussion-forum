import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { BbsText } from "@/components/bbs/preferences-provider";
import { TopicThread } from "@/components/opinions/topic-thread";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { getApprovedOpinionsForTopic } from "@/lib/data/opinions";
import { getTopicDetailSnapshot } from "@/lib/data/topics";
import { formatExpiresLabel, formatStartedLabel } from "@/lib/format-time";
import { uuidSchema } from "@/lib/validators";

async function TopicDetailView({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const [{ topic, nowMs }, opinions] = await Promise.all([
    getTopicDetailSnapshot(id),
    getApprovedOpinionsForTopic(id),
  ]);

  if (!topic) {
    notFound();
  }

  const isClosed = topic.status === "closed";
  const startedLabel = formatStartedLabel(topic.createdAt, nowMs);
  const expiresLabel = formatExpiresLabel(
    topic.status,
    topic.expiresAt,
    nowMs
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="btn-term inline-block border border-dimborder bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-phosphor"
        >
          <BbsText
            jp="[ <- 目録へ戻る · DIRECTORY ]"
            en="[ <- RETURN TO DIRECTORY ]"
          />
        </Link>
        <Link
          href="/topics"
          className="btn-term inline-block border border-forest bg-crtblack px-3 py-1.5 text-xs uppercase text-emerald"
        >
          <BbsText jp="[ 書庫 · ARCHIVES ]" en="[ ALL_ARCHIVES ]" />
        </Link>
      </div>

      <header className="mb-6 border border-phosphor bg-crtblack p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-forest pb-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`border bg-crtblack px-2 py-0.5 text-xs font-bold uppercase ${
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
              <span className="border border-phosphor bg-crtblack px-2 py-0.5 text-[11px] font-bold text-phosphor">
                <BbsText
                  jp="★ 今週の議題 // WEEKLY"
                  en="* QUESTION OF THE WEEK"
                />
              </span>
            )}
          </div>
          <span className="text-xs uppercase text-emerald">
            {startedLabel} {"//"} {expiresLabel}
          </span>
        </div>

        <h2 className="mb-3 font-vt text-3xl leading-tight tracking-wide text-phosphor sm:text-4xl">
          {topic.topicNumber}. {topic.title}
        </h2>

        <p className="text-xs leading-relaxed text-emerald sm:text-sm">
          &gt; {topic.description}
        </p>
      </header>

      <TopicThread
        topicId={topic.id}
        isClosed={isClosed}
        initialOpinions={opinions}
        nowMs={nowMs}
      />
    </>
  );
}

export default function TopicDetailPage({
  params,
}: PageProps<"/topics/[id]">) {
  return (
    <BbsPageLayout activeNav="archive">
      <Suspense fallback={<TopicListSkeleton count={3} />}>
        <TopicDetailView params={params} />
      </Suspense>
    </BbsPageLayout>
  );
}
