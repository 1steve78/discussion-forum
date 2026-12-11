"use client";

import Link from "next/link";
import { BbsShell } from "@/components/bbs/bbs-shell";
import { BbsText } from "@/components/bbs/preferences-provider";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <BbsShell>
      <section className="mx-auto my-6 max-w-lg border border-crtred bg-crtblack p-6 text-center">
        <div className="mb-3 inline-block border border-crtred bg-crtblack px-3 py-1 text-xs font-bold uppercase text-crtred">
          <BbsText
            jp="[ ! SYS_FAULT // 通信障害 ]"
            en="[ ! SYS_FAULT // CARRIER INTERRUPTED ]"
          />
        </div>
        <h2 className="mb-2 font-vt text-3xl uppercase tracking-wider text-phosphor">
          <BbsText
            jp="通信エラー // TRANSMISSION ERROR"
            en="NODE 01 TRANSMISSION ERROR"
          />
        </h2>
        <p className="mb-5 text-xs leading-relaxed text-emerald">
          &gt; An unexpected fault occurred while reading the message base.
          {error.digest ? ` (REF: ${error.digest})` : ""}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="btn-term border border-phosphor bg-phosphor px-4 py-2 text-xs font-bold uppercase text-crtblack"
          >
            [ RETRY CONNECTION ]
          </button>
          <Link
            href="/"
            className="btn-term border border-dimborder bg-crtblack px-4 py-2 text-xs font-bold uppercase text-phosphor"
          >
            [ RETURN TO DIRECTORY ]
          </Link>
        </div>
      </section>
    </BbsShell>
  );
}
