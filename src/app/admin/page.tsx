import { connection } from "next/server";
import { Suspense } from "react";
import { AdminConsole } from "@/components/admin/admin-console";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import { isAdminAuthenticated, isAdminAuthConfigured } from "@/lib/admin-auth";
import { getModerationQueue } from "@/lib/data/moderation";
import { getArchiveBoardData } from "@/lib/data/topics";

async function AdminPortalView() {
  await connection();

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) {
    return <AdminLoginForm isConfigured={isAdminAuthConfigured()} />;
  }

  const [{ topics, nowMs }, queue] = await Promise.all([
    getArchiveBoardData(),
    getModerationQueue(),
  ]);

  return (
    <AdminConsole
      initialTopics={topics}
      initialQueue={queue}
      nowMs={nowMs}
    />
  );
}

export default function AdminPage() {
  return (
    <BbsPageLayout activeNav="admin">
      <Suspense fallback={<TopicListSkeleton count={3} />}>
        <AdminPortalView />
      </Suspense>
    </BbsPageLayout>
  );
}
