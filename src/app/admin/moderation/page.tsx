import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ModerationQueuePanel } from "@/components/admin/moderation-queue-panel";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getModerationSnapshot } from "@/lib/data/moderation";

async function ModerationContent() {
  await connection();

  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }

  const { queue, nowMs } = await getModerationSnapshot();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-phosphor pb-3">
        <div>
          <Link
            href="/admin"
            className="btn-term mb-1 inline-block border border-dimborder bg-crtblack px-2 py-0.5 text-xs text-phosphor"
          >
            &lt;- RETURN TO SYSOP CONSOLE
          </Link>
          <h2 className="font-vt text-3xl uppercase tracking-wider text-phosphor">
            MODERATION &amp; FLAGGED QUEUE
          </h2>
        </div>

        <span
          className={`border bg-crtblack px-2 py-0.5 text-xs font-bold uppercase ${
            queue.stats.pendingReportCount > 0
              ? "border-crtred text-crtred"
              : "border-phosphor text-phosphor"
          }`}
        >
          PENDING: {queue.stats.pendingReportCount}
        </span>
      </div>

      <ModerationQueuePanel initialQueue={queue} nowMs={nowMs} />
    </div>
  );
}

export default function AdminModerationPage() {
  return (
    <BbsPageLayout activeNav="admin">
      <Suspense fallback={<TopicListSkeleton count={2} />}>
        <ModerationContent />
      </Suspense>
    </BbsPageLayout>
  );
}
