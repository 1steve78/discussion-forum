import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BbsPageLayout } from "@/components/bbs/bbs-page-layout";
import { BbsText } from "@/components/bbs/preferences-provider";
import { QotwBanner } from "@/components/topics/qotw-banner";
import { TopicCard } from "@/components/topics/topic-card";
import { TopicListSkeleton } from "@/components/topics/topic-list-skeleton";
import {
  getHomeBoardData,
} from "@/lib/data/topics";

async function ActiveMessageBase() {
  await connection();

  const { qotw, activeTopics, totalTopicCount, nowMs } =
    await getHomeBoardData();

  return (
    <>
      {qotw && <QotwBanner topic={qotw} nowMs={nowMs} />}

      <section aria-labelledby="current-discussions-heading">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2 border-b border-phosphor pb-2">
          <div>
            <span className="block text-[11px] uppercase tracking-widest text-emerald">
              <BbsText
                jp="DIRECTORY // /匿名掲示板/進行中"
                en="DIRECTORY // /MESSAGE_BASE/ACTIVE"
              />
            </span>
            <h2
              id="current-discussions-heading"
              className="font-vt text-2xl uppercase tracking-wider text-phosphor sm:text-3xl"
            >
              <BbsText
                jp="■ 現在の議論 · CURRENT DISCUSSIONS"
                en="CURRENT DISCUSSIONS"
              />
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-emerald">
              [{activeTopics.length}{" "}
              <BbsText
                jp="進行中"
                en={`ACTIVE THREAD${activeTopics.length === 1 ? "" : "S"}`}
              />
              ]
            </span>
            <Link
              href="/topics/new"
              className="btn-term border border-phosphor bg-crtblack px-3 py-1 text-xs font-bold uppercase text-phosphor"
            >
              <BbsText jp="[ + 新規話題を作成 ]" en="[ + NEW TOPIC ]" />
            </Link>
          </div>
        </div>

        {activeTopics.length === 0 ? (
          <div className="border border-dashed border-dimborder bg-crtblack p-8 text-center">
            <p className="mb-2 text-sm font-bold uppercase text-phosphor">
              &gt;{" "}
              <BbsText
                jp="書き込みバッファ空 // MESSAGE BASE EMPTY"
                en="MESSAGE BASE BUFFER EMPTY"
              />
            </p>
            <p className="mb-4 text-xs text-emerald">
              <BbsText
                jp="現在公開中のスレッドはありません。最初の話題を立ち上げましょう。"
                en="No active topics on BBS Node 01 yet. Start the first open discussion."
              />
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/topics/new"
                className="btn-term border border-phosphor bg-phosphor px-4 py-2 text-xs font-bold uppercase text-crtblack"
              >
                <BbsText
                  jp="[ + 新規話題を開く -> ]"
                  en="[ + START NEW TOPIC -> ]"
                />
              </Link>
              {totalTopicCount > 0 && (
                <Link
                  href="/topics"
                  className="btn-term border border-phosphor bg-crtblack px-4 py-2 text-xs font-bold uppercase text-phosphor"
                >
                  <BbsText
                    jp={`[ 過去ログ一覧 (${totalTopicCount}) -> ]`}
                    en={`[ VIEW ARCHIVES (${totalTopicCount}) -> ]`}
                  />
                </Link>
              )}
              <Link
                href="/admin"
                className="btn-term border border-dimborder bg-crtblack px-4 py-2 text-xs font-bold uppercase text-emerald"
              >
                <BbsText
                  jp="[ 管理室へ · SYSOP -> ]"
                  en="[ SYSOP CONSOLE -> ]"
                />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {activeTopics.map((topic) => (
              <TopicCard key={topic.id} topic={topic} nowMs={nowMs} />
            ))}
          </div>
        )}

        <div className="mt-8 border border-dashed border-dimborder bg-crtblack p-4 text-center">
          <p className="mb-2.5 text-xs text-emerald sm:text-sm">
            &gt;{" "}
            <BbsText
              jp="過去ログ・締切済みのスレッドを閲覧しますか？"
              en="Query historical message boards or locked weekly threads?"
            />
          </p>
          <Link
            href="/topics"
            className="btn-term inline-block border border-phosphor bg-crtblack px-4 py-2 text-xs font-bold uppercase text-phosphor"
          >
            <BbsText
              jp={`[ 書庫・全スレッド一覧 (${totalTopicCount}) -> ]`}
              en={`[ ACCESS ALL ARCHIVES (${totalTopicCount}) -> ]`}
            />
          </Link>
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <BbsPageLayout activeNav="home">
      <Suspense fallback={<TopicListSkeleton count={3} />}>
        <ActiveMessageBase />
      </Suspense>
    </BbsPageLayout>
  );
}
