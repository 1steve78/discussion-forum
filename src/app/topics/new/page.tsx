import Link from "next/link";
import { BroadcastTopicForm } from "@/components/admin/broadcast-topic-form";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { BbsText } from "@/components/bbs/preferences-provider";

export default function NewPublicTopicPage() {
  return (
    <BbsPageLayout activeNav="new">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-phosphor pb-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="btn-term inline-block border border-dimborder bg-crtblack px-2 py-0.5 text-xs text-phosphor"
              >
                <BbsText
                  jp="<- 目録へ戻る (DIRECTORY)"
                  en="<- RETURN TO DIRECTORY"
                />
              </Link>
              <Link
                href="/topics"
                className="btn-term inline-block border border-forest bg-crtblack px-2 py-0.5 text-xs text-emerald"
              >
                <BbsText jp="書庫 · ARCHIVES" en="ALL_ARCHIVES" />
              </Link>
            </div>
            <h2 className="font-vt text-3xl uppercase tracking-wider text-phosphor">
              <BbsText
                jp="■ 新規スレッド作成 · START DISCUSSION"
                en="START NEW DISCUSSION TOPIC"
              />
            </h2>
          </div>

          <span className="border border-phosphor bg-crtblack px-2.5 py-1 text-xs font-bold uppercase text-phosphor">
            <BbsText
              jp="一般公開作成 · NO ADMIN"
              en="PUBLIC_CALLER · NO ADMIN"
            />
          </span>
        </div>

        <BroadcastTopicForm mode="public" redirectOnSuccess />
      </div>
    </BbsPageLayout>
  );
}
