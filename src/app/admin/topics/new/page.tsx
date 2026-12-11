import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BroadcastTopicForm } from "@/components/admin/broadcast-topic-form";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { isAdminAuthenticated } from "@/lib/admin-auth";

async function NewTopicContent() {
  await connection();

  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }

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
            BROADCAST NEW TOPIC
          </h2>
        </div>
        <span className="border border-phosphor bg-crtblack px-2 py-0.5 text-xs font-bold uppercase text-phosphor">
          SYSOP_SESSION
        </span>
      </div>

      <BroadcastTopicForm redirectOnSuccess />
    </div>
  );
}

export default function NewTopicPage() {
  return (
    <BbsPageLayout activeNav="admin">
      <Suspense fallback={<TopicListSkeleton count={1} />}>
        <NewTopicContent />
      </Suspense>
    </BbsPageLayout>
  );
}
