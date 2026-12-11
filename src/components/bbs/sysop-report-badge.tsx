import { connection } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getPendingReportCount } from "@/lib/data/moderation";

export async function SysopReportBadge() {
  await connection();

  const authenticated = await isAdminAuthenticated();
  if (!authenticated) return null;

  const count = await getPendingReportCount();
  if (count <= 0) return null;

  return (
    <span className="bg-crtred px-1.5 py-0.5 text-[11px] font-bold text-crtblack">
      {count}
    </span>
  );
}
