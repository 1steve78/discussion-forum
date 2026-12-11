import Link from "next/link";
import { BbsShell } from "@/components/bbs/bbs-shell";
import { BbsText } from "@/components/bbs/preferences-provider";

export default function NotFoundPage() {
  return (
    <BbsShell>
      <section className="mx-auto my-6 max-w-lg border border-crtred bg-crtblack p-6 text-center">
        <div className="mb-3 inline-block border border-crtred bg-crtblack px-3 py-1 text-xs font-bold uppercase text-crtred">
          <BbsText
            jp="[ ! 404 // 回線未接続 · NOT FOUND ]"
            en="[ ! 404 // NODE NOT FOUND ]"
          />
        </div>
        <h2 className="mb-2 font-vt text-3xl uppercase tracking-wider text-phosphor">
          <BbsText
            jp="信号途絶 // NODE NOT FOUND"
            en="SIGNAL LOST ON BBS NODE 01"
          />
        </h2>
        <p className="mb-5 text-xs leading-relaxed text-emerald">
          &gt; The requested thread or message buffer does not exist or has been
          purged from the directory.
        </p>
        <Link
          href="/"
          className="btn-term inline-block border border-phosphor bg-phosphor px-4 py-2 text-xs font-bold uppercase text-crtblack"
        >
          [ &lt;- RETURN TO ACTIVE_TOPICS ]
        </Link>
      </section>
    </BbsShell>
  );
}
