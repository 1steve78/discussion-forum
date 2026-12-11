import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { getFeaturedQuestionOfTheWeek } from "@/lib/data/topics";

async function WeeklyPromptResolver() {
  await connection();

  const qotw = await getFeaturedQuestionOfTheWeek();
  if (qotw) {
    redirect(`/topics/${qotw.id}`);
  }

  return (
    <section className="border border-crtamber bg-crtblack p-6 text-center">
      <div className="mb-3 inline-block border border-crtamber bg-crtblack px-3 py-1 text-xs font-bold uppercase text-crtamber">
        * NO FEATURED QUESTION OF THE WEEK *
      </div>
      <p className="mb-5 text-xs leading-relaxed text-emerald sm:text-sm">
        &gt; No active thread is currently pinned as Question of the Week.
        Browse all active discussions or check historical archives.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="btn-term border border-phosphor bg-phosphor px-4 py-2 text-xs font-bold uppercase text-crtblack"
        >
          [ ACTIVE_TOPICS -&gt; ]
        </Link>
        <Link
          href="/topics"
          className="btn-term border border-dimborder bg-crtblack px-4 py-2 text-xs font-bold uppercase text-phosphor"
        >
          [ ALL_ARCHIVES -&gt; ]
        </Link>
      </div>
    </section>
  );
}

export default function WeeklyPromptPage() {
  return (
    <BbsPageLayout activeNav="qotw">
      <Suspense fallback={<TopicListSkeleton count={1} />}>
        <WeeklyPromptResolver />
      </Suspense>
    </BbsPageLayout>
  );
}
