import { BbsShell } from "@/components/bbs/bbs-shell";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";

export default function LoadingPage() {
  return (
    <BbsShell>
      <TopicListSkeleton count={3} />
    </BbsShell>
  );
}
