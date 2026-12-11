import { BbsText } from "@/components/bbs/preferences-provider";

export function TopicListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4" aria-label="Loading message base">
      <div className="border border-dimborder bg-crtblack p-3 text-xs uppercase text-emerald">
        &gt;{" "}
        <BbsText
          jp="通信中... READING MESSAGE_BASE BUFFER..."
          en="READING MESSAGE_BASE BUFFER..."
        />{" "}
        <span className="bbs-cursor">_</span>
      </div>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="border border-forest bg-crtblack p-4 sm:p-5"
        >
          <div className="mb-2 flex items-center justify-between border-b border-forest pb-2 text-xs text-forest">
            <span>[------]</span>
            <span>LOADING RECORD #{index + 1}</span>
          </div>
          <div className="my-2 font-vt text-2xl text-forest">
            .. ........................................
          </div>
          <div className="border-t border-dashed border-forest pt-3 text-xs text-forest">
            &gt; FETCHING PACKETS...
          </div>
        </div>
      ))}
    </div>
  );
}
