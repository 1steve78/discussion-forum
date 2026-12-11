"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";

interface AdminLoginFormProps {
  isConfigured: boolean;
}

export function AdminLoginForm({ isConfigured }: AdminLoginFormProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || !passcode.trim()) return;

    setSubmitting(true);
    try {
      const response = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });

      const payload = (await response.json().catch(() => null)) as {
        authenticated?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.authenticated) {
        showToast(
          payload?.error ?? "ACCESS DENIED: Invalid SysOp passcode.",
          "error"
        );
        return;
      }

      setPasscode("");
      showToast("SysOp access granted. Welcome back.", "success");
      router.refresh();
    } catch {
      showToast("Network error while verifying SysOp credentials.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto my-6 max-w-md">
      <div className="border border-phosphor bg-crtblack p-6">
        <div className="mb-4 flex items-center justify-between border-b border-phosphor pb-3">
          <span className="text-sm font-bold uppercase tracking-wider text-phosphor">
            {isJp
              ? "管理室 // SYSOP RESTRICTED ACCESS"
              : "SYSOP RESTRICTED ACCESS"}
          </span>
          <span className="text-xs font-bold text-crtred">
            {isJp ? "[施錠 / LOCKED]" : "[LOCKED]"}
          </span>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-emerald">
          &gt; SECURITY LEVEL 9 REQUIRED. SysOp sessions are verified
          server-side via HMAC-signed HTTP-only cookies.
        </p>

        {!isConfigured && (
          <div className="mb-4 border border-crtamber bg-crtblack p-3 text-xs text-crtamber">
            [!] ADMIN_PASSWORD or ADMIN_SESSION_SECRET in .env.local is still a
            placeholder. Replace both before signing in.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label
            htmlFor="admin-passcode"
            className="mb-1.5 block text-xs font-bold uppercase text-phosphor"
          >
            &gt; ENTER SYSOP PASSCODE:
          </label>
          <input
            type="password"
            id="admin-passcode"
            required
            disabled={submitting}
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter SysOp passphrase..."
            className="mb-4 w-full border border-dimborder bg-crtblack p-2.5 font-mono text-sm text-phosphor placeholder:text-emerald/50 focus:border-phosphor focus:outline-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="btn-term w-full border border-phosphor bg-phosphor py-2.5 text-xs font-bold uppercase text-crtblack disabled:opacity-60"
          >
            {submitting
              ? "[ VERIFYING CLEARANCE... ]"
              : "[ INITIALIZE SYSOP SESSION -> ]"}
          </button>
        </form>
      </div>
    </section>
  );
}
