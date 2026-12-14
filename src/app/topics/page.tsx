import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { BbsText } from "@/components/bbs/preferences-provider";
import { TopicCard } from "@/components/topics/topic-card";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { getArchiveBoardData } from "@/lib/data/topics";

type StatusFilter = "all" | "active" | "closed";

function resolveFilter(raw: string | string[] | undefined): StatusFilter {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "active" || value === "closed") {
    return value;
  }
  return "all";
}

async function ArchiveDirectory({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const resolvedParams = await searchParams;
  const filter = resolveFilter(resolvedParams.status);
  const { topics: allTopics, nowMs } = await getArchiveBoardData();

  const activeCount = allTopics.filter((t) => t.status === "active").length;
  const closedCount = allTopics.length - activeCount;

  const filteredTopics =
    filter === "all"
      ? allTopics
      : allTopics.filter((topic) => topic.status === filter);

  const filterLinkClass = (target: StatusFilter) =>
    `btn-term border px-3 py-1.5 text-xs font-bold uppercase ${
      filter === target
        ? "border-phosphor bg-phosphor text-crtblack"
        : "border-dimborder bg-crtblack text-phosphor"
    }`;

  return (
    <section aria-labelledby="archive-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-phosphor pb-3">
        <div>
          <Link
            href="/"
            className="btn-term mb-1 inline-block border border-dimborder bg-crtblack px-2 py-0.5 text-xs text-phosphor"
          >
            <BbsText
              jp="<- CD .. (目録へ戻る)"
              en="<- CD .. (RETURN TO ACTIVE TOPICS)"
            />
          </Link>
          <h2
            id="archive-heading"
            className="font-vt text-3xl uppercase tracking-wider text-phosphor"
          >
            <BbsText
              jp="■ 過去ログ一覧 · ALL ARCHIVES"
              en="ALL DISCUSSIONS & ARCHIVES"
            />
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="border border-dimborder bg-crtblack px-2.5 py-1 text-xs text-phosphor">
            <BbsText jp="件数 INDEX:" en="INDEX_COUNT:" /> {filteredTopics.length}
          </span>
          <Link
            href="/topics/new"
            className="btn-term border border-phosphor bg-crtblack px-3 py-1 text-xs font-bold uppercase text-phosphor"
          >
            <BbsText jp="[ + 新規話題 ]" en="[ + NEW TOPIC ]" />
          </Link>
        </div>
      </div>

      {/* Status Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href="/topics" className={filterLinkClass("all")}>
          <BbsText
            jp={`[全て / ALL (${allTopics.length})]`}
            en={`[ALL (${allTopics.length})]`}
          />
        </Link>
        <Link
          href="/topics?status=active"
          className={filterLinkClass("active")}
        >
          <BbsText
            jp={`[公開 / OPEN (${activeCount})]`}
            en={`[OPEN (${activeCount})]`}
          />
        </Link>
        <Link
          href="/topics?status=closed"
          className={filterLinkClass("closed")}
        >
          <BbsText
            jp={`[締切 / CLOSED (${closedCount})]`}
            en={`[CLOSED (${closedCount})]`}
          />
        </Link>
      </div>

      {filteredTopics.length === 0 ? (
        <div className="border border-dashed border-dimborder bg-crtblack p-8 text-center">
          <p className="mb-2 text-sm font-bold uppercase text-phosphor">
            &gt; NO RECORDS MATCH FILTER [{filter.toUpperCase()}]
          </p>
          <p className="text-xs text-emerald">
            <BbsText
              jp="「+ 新規話題」からスレッドを作成するか、別のフィルタを選択してください。"
              en="Start a new discussion with [+ NEW TOPIC] or switch the archive filter."
            />
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTopics.map((topic) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              showExpiry
              nowMs={nowMs}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function TopicsArchivePage({
  searchParams,
}: PageProps<"/topics">) {
  return (
    <BbsPageLayout activeNav="archive">
      <Suspense fallback={<TopicListSkeleton count={4} />}>
        <ArchiveDirectory searchParams={searchParams} />
      </Suspense>
    </BbsPageLayout>
  );
}
