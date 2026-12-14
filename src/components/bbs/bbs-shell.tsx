"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BbsTourModal,
  type TourFocusZone,
} from "@/components/bbs/bbs-tour-modal";
import {
  CRT_THEME_OPTIONS,
  useBbsPreferences,
} from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";
import {
  getOrCreateAnonymousToken,
  SCANLINE_STORAGE_KEY,
  TOUR_COMPLETED_STORAGE_KEY,
} from "@/lib/anonymous-token";

const SCANLINE_EVENT = "tcr-scanline-change";
const TOUR_EVENT = "tcr-tour-change";

export type BbsNavKey = "home" | "archive" | "qotw" | "new" | "admin";

function subscribeScanlines(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(SCANLINE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(SCANLINE_EVENT, onStoreChange);
  };
}

function getScanlinesSnapshot(): boolean {
  return localStorage.getItem(SCANLINE_STORAGE_KEY) !== "off";
}

function subscribeTour(onStoreChange: () => void): () => void {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(TOUR_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(TOUR_EVENT, onStoreChange);
  };
}

function getTourCompletedSnapshot(): boolean {
  return localStorage.getItem(TOUR_COMPLETED_STORAGE_KEY) === "done";
}

function subscribeNoop(): () => void {
  return () => {};
}

function formatClock(now: Date): { short: string; full: string } {
  const dateStr = now.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "2-digit",
  });
  const timeStr = now.toTimeString().split(" ")[0] ?? "00:00:00";
  return {
    short: `${dateStr} ${timeStr.slice(0, 5)}`,
    full: `${dateStr} ${timeStr}`,
  };
}

interface BbsShellProps {
  children: React.ReactNode;
  activeNav?: BbsNavKey;
  reportBadgeSlot?: React.ReactNode;
}

export function BbsShell({
  children,
  activeNav,
  reportBadgeSlot,
}: BbsShellProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const { theme, jpMode, setTheme, toggleJpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";

  const scanlinesEnabled = useSyncExternalStore(
    subscribeScanlines,
    getScanlinesSnapshot,
    () => true
  );
  const tourCompleted = useSyncExternalStore(
    subscribeTour,
    getTourCompletedSnapshot,
    () => true
  );
  const anonToken = useSyncExternalStore(
    subscribeNoop,
    getOrCreateAnonymousToken,
    () => "anon_......"
  );

  const [manualTourOpen, setManualTourOpen] = useState(false);
  const [tourKey, setTourKey] = useState(0);
  const [tourZone, setTourZone] = useState<TourFocusZone | null>(null);
  const [clock, setClock] = useState({
    short: "--/--/-- --:--",
    full: "--:--:--",
  });

  const isTourOpen = manualTourOpen || !tourCompleted;

  useEffect(() => {
    document.body.classList.toggle("scanlines-off", !scanlinesEnabled);
  }, [scanlinesEnabled]);

  useEffect(() => {
    const tick = () => setClock(formatClock(new Date()));
    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  // Classic BBS 1-5 keyboard menu navigation when not typing or viewing tour
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTourOpen) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = document.activeElement as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === "1") router.push("/");
      if (event.key === "2") router.push("/topics");
      if (event.key === "3") router.push("/topics/weekly");
      if (event.key === "4") router.push("/topics/new");
      if (event.key === "5") router.push("/admin");
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isTourOpen, router]);

  const toggleScanlines = () => {
    const next = !scanlinesEnabled;
    localStorage.setItem(SCANLINE_STORAGE_KEY, next ? "on" : "off");
    window.dispatchEvent(new Event(SCANLINE_EVENT));
    showToast(
      isJp
        ? `CRT走査線フィルタ ${next ? "ON (有効)" : "OFF (解除)"}.`
        : `CRT scanlines ${next ? "ENABLED" : "OFF"}.`,
      "info"
    );
  };

  const currentThemeIndex = Math.max(
    0,
    CRT_THEME_OPTIONS.findIndex((item) => item.id === theme)
  );
  const currentThemeOption =
    CRT_THEME_OPTIONS[currentThemeIndex] ?? CRT_THEME_OPTIONS[0];

  const handleCycleTheme = () => {
    const nextOption =
      CRT_THEME_OPTIONS[(currentThemeIndex + 1) % CRT_THEME_OPTIONS.length];
    setTheme(nextOption.id);
    const label = isJp ? nextOption.jpLabel : nextOption.shortLabel;
    showToast(
      isJp ? `表示テーマ変更: ${label}` : `CRT theme set to ${label}.`,
      "info"
    );
  };

  const handleToggleJp = () => {
    const next = toggleJpMode();
    showToast(
      next === "jp"
        ? "日本語BBSモード ON (JP+)"
        : "English BBS mode ON (Minimal JP)",
      "info"
    );
  };

  const openTour = () => {
    setTourKey((prev) => prev + 1);
    setManualTourOpen(true);
  };

  const closeTour = () => {
    localStorage.setItem(TOUR_COMPLETED_STORAGE_KEY, "done");
    window.dispatchEvent(new Event(TOUR_EVENT));
    setManualTourOpen(false);
    setTourZone(null);
  };

  const currentNav = activeNav ?? null;

  const navClass = (key: BbsNavKey, isFlex = false) => {
    const isActive = currentNav === key;
    return [
      "btn-term border px-3 py-2 text-xs font-bold uppercase",
      isFlex
        ? "flex items-center justify-between sm:justify-center gap-2"
        : "text-left sm:text-center",
      isActive
        ? "border-phosphor bg-phosphor text-crtblack"
        : "border-dimborder bg-crtblack text-phosphor",
    ].join(" ");
  };

  const zoneHighlight = (zone: TourFocusZone) =>
    tourZone === zone ? "relative z-40 outline-2 outline-phosphor" : "";

  return (
    <>
      <BbsTourModal
        key={tourKey}
        open={isTourOpen}
        anonToken={anonToken}
        onStepZoneChange={setTourZone}
        onClose={closeTour}
      />

      {/* Top BBS Modem & CRT Control Bar */}
      <header className="bg-crtblack">
        <div
          className={`mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 border-b border-dimborder bg-crtblack px-4 py-2 text-xs ${zoneHighlight(
            "topbar"
          )}`}
        >
          <div className="flex items-center gap-3">
            <span className="border border-phosphor bg-crtblack px-2 py-0.5 font-bold uppercase text-phosphor">
              {isJp ? "[ 接続中 // ONLINE ]" : "[ ONLINE ]"}
            </span>
            <span className="uppercase text-emerald">
              {isJp
                ? "2400bps · 第壱電算室 NODE-01"
                : "2400 BAUD · BBS NODE-01"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase">
            <span className="mr-1 hidden text-emerald md:inline">
              {clock.short}
            </span>

            {/* CRT Theme Cycler */}
            <button
              type="button"
              onClick={handleCycleTheme}
              aria-label={`Cycle CRT color theme (current: ${currentThemeOption.shortLabel})`}
              className="btn-term border border-dimborder bg-crtblack px-2 py-0.5 font-bold uppercase text-phosphor"
              title={`Click to switch CRT theme (current: ${currentThemeOption.shortLabel})`}
            >
              {isJp
                ? `テーマ: ${currentThemeOption.jpLabel}`
                : `THEME: ${currentThemeOption.shortLabel}`}
            </button>

            {/* Japanese Density Toggle */}
            <button
              type="button"
              aria-pressed={isJp}
              onClick={handleToggleJp}
              className={`btn-term border px-2 py-0.5 font-bold uppercase ${
                isJp
                  ? "border-phosphor bg-crtblack text-phosphor"
                  : "border-dimborder bg-crtblack text-emerald"
              }`}
              title="Toggle Japanese BBS styling density"
            >
              {isJp ? "JP: ON" : "JP: OFF"}
            </button>

            {/* CRT Scanline Toggle */}
            <button
              type="button"
              onClick={toggleScanlines}
              className="btn-term border border-dimborder bg-crtblack px-2 py-0.5 font-bold uppercase text-phosphor"
              title="Toggle CRT Scanline Overlay"
            >
              {isJp
                ? `走査線:${scanlinesEnabled ? "ON" : "OFF"}`
                : `SCAN:${scanlinesEnabled ? "ON" : "OFF"}`}
            </button>

            {/* Replay Tour */}
            <button
              type="button"
              onClick={openTour}
              className="btn-term border border-dimborder bg-crtblack px-2 py-0.5 font-bold uppercase text-phosphor"
              title="Open website walkthrough"
            >
              {isJp ? "[ ? 案内 ]" : "[ ? TOUR ]"}
            </button>
          </div>
        </div>

        {/* Crisp Terminal Masthead Banner */}
        <div className="mx-auto max-w-4xl px-4 pb-5 pt-4">
          <div
            className={`bbs-masthead bg-crtblack px-4 py-5 text-center sm:px-6 sm:py-6 ${zoneHighlight(
              "masthead"
            )}`}
          >
            <div className="bbs-masthead-kicker text-[11px] tracking-[0.2em] text-emerald sm:text-xs">
              {isJp
                ? "【 匿名電子掲示板 · BBS NODE 01 · EST. 2026 】"
                : "ANONYMOUS BBS NODE 01 · EST. 2026"}
            </div>

            <Link
              href="/"
              className="my-3 flex items-center justify-center gap-3 font-pixel text-3xl font-bold leading-none tracking-wider text-phosphor sm:text-4xl md:text-5xl"
            >
              {theme === "newsprint" && (
                <svg
                  viewBox="0 0 36 36"
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 sm:h-10 sm:w-10"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="11"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M18 7 A11 11 0 0 0 18 29 A7 11 0 0 1 18 7 Z"
                    fill="currentColor"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="var(--crt-amber)"
                    strokeWidth="0.9"
                    strokeDasharray="1.8 2.4"
                  />
                </svg>
              )}
              <span>Paglus匿名</span>
              {theme === "newsprint" && (
                <span className="border border-phosphor bg-phosphor px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-crtblack sm:text-xs">
                  VOL. I
                </span>
              )}
            </Link>

            <div className="mx-auto max-w-2xl text-xs text-emerald sm:text-sm">
              {isJp
                ? '"Speak freely." — 誰にも知られずに、本音を記せ。'
                : '"Speak freely. Nobody needs to know it\'s you."'}{" "}
              <span className="bbs-cursor text-phosphor">_</span>
            </div>
          </div>

          {/* Classic Numbered BBS Main Menu Commands */}
          <nav
            aria-label="BBS Main Menu"
            className={`mt-4 bg-crtblack font-mono ${zoneHighlight("nav")}`}
          >
            <div className="mb-2 text-[11px] uppercase tracking-wider text-emerald">
              {isJp
                ? "コマンド選択 [1-5] // MAIN MENU:"
                : "MAIN MENU - ENTER SELECTION [1-5] OR CLICK COMMAND:"}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-5">
              <Link href="/" className={navClass("home")}>
                {isJp ? "[1] 進行中 · ACTIVE" : "[1] ACTIVE_TOPICS"}
              </Link>
              <Link href="/topics" className={navClass("archive")}>
                {isJp ? "[2] 書庫 · ARCHIVES" : "[2] ALL_ARCHIVES"}
              </Link>
              <Link href="/topics/weekly" className={navClass("qotw")}>
                {isJp ? "[3] ★ 今週の議題" : "[3] * WEEKLY"}
              </Link>
              <Link href="/topics/new" className={navClass("new")}>
                {isJp ? "[4] + 新規話題" : "[4] + NEW_TOPIC"}
              </Link>
              <Link href="/admin" className={navClass("admin", true)}>
                <span>{isJp ? "[5] 管理室" : "[5] SYSOP_ADMIN"}</span>
                {reportBadgeSlot}
              </Link>
            </div>
          </nav>
        </div>
      </header>

      {/* Main Terminal Viewport */}
      <main
        className={`mx-auto w-full max-w-4xl flex-grow bg-crtblack px-4 py-4 sm:py-6 ${zoneHighlight(
          "main"
        )}`}
      >
        {children}
      </main>

      {/* Bottom BBS Status Bar & Privacy Manifesto */}
      <footer
        className={`mt-8 border-t border-dimborder bg-crtblack ${zoneHighlight(
          "footer"
        )}`}
      >
        <div className="mx-auto max-w-4xl px-4 py-4">
          <div className="mb-3 border border-forest bg-crtblack p-3 text-xs leading-relaxed text-emerald">
            <span className="font-bold text-phosphor">
              {isJp
                ? "[匿名規定 // PRIVACY PROTOCOL]:"
                : "[PRIVACY PROTOCOL]:"}
            </span>{" "}
            {isJp ? (
              <>
                登録不要・IP非公開 (NO ACCOUNTS / NO PUBLIC IP LOGS).
                ローカル識別子{" "}
                <code className="border border-forest bg-crtblack px-1 text-phosphor">
                  {anonToken}
                </code>{" "}
                は重複投票防止にのみ使用され、投稿文はすべてサニタイズされます。
              </>
            ) : (
              <>
                NO ACCOUNTS. NO PROFILES. NO IP ADDRESSES LOGGED PUBLICLY. A
                volatile local session hash (
                <code className="border border-forest bg-crtblack px-1 text-phosphor">
                  {anonToken}
                </code>
                ) prevents duplicate reaction votes. All incoming text is
                sanitized against script injection.
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest pt-2.5 font-mono text-xs text-phosphor">
            <div>
              {isJp ? "投稿者: " : "User: "}
              <span className="font-bold">
                {isJp ? "名無しさん (ANON)" : "ANONYMOUS"}
              </span>
            </div>
            <div>
              {isJp ? "回線: " : "Nodes: "}
              <span className="font-bold">{isJp ? "NODE-01" : "1"}</span>
            </div>
            <div>
              {isJp ? "認証: " : "Auth: "}
              <span className="font-bold">{isJp ? "不要 (NONE)" : "NONE"}</span>
            </div>
            <div>
              {isJp ? "2400bps" : "2400 BAUD"} · <span>{clock.full}</span>{" "}
              <span className="bbs-cursor">█</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
