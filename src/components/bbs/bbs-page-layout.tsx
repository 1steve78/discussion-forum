import { Suspense } from "react";
import { BbsShell, type BbsNavKey } from "@/components/bbs/bbs-shell";
import { SysopReportBadge } from "@/components/bbs/sysop-report-badge";

interface BbsPageLayoutProps {
  children: React.ReactNode;
  activeNav?: BbsNavKey;
}

export function BbsPageLayout({ children, activeNav }: BbsPageLayoutProps) {
  return (
    <BbsShell
      activeNav={activeNav}
      reportBadgeSlot={
        <Suspense fallback={null}>
          <SysopReportBadge />
        </Suspense>
      }
    >
      {children}
    </BbsShell>
  );
}
