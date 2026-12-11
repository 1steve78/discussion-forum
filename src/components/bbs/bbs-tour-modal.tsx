"use client";

import { useEffect, useState } from "react";

export type TourFocusZone = "masthead" | "nav" | "main" | "footer" | "topbar";

interface TourStep {
  code: string;
  zone: TourFocusZone;
  titleJp: string;
  titleEn: string;
  summary: string;
  bullets: readonly string[];
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    code: "01",
    zone: "masthead",
    titleJp: "ようこそ · Paglus匿名へ",
    titleEn: "WELCOME TO BBS NODE 01",
    summary:
      "Paglus匿名は登録不要の匿名掲示板です。No accounts, no profiles, and no social clout—just open topics and unfiltered conversation.",
    bullets: [
      "NO REGISTRATION: Anyone can read and join discussions immediately.",
      "ANONYMOUS TOKEN: A local browser hash (shown in the footer) prevents duplicate votes without tracking your identity.",
      "PLAIN-TEXT SAFE: All posts are sanitized against HTML and script injection.",
    ],
  },
  {
    code: "02",
    zone: "nav",
    titleJp: "案内 · コマンド操作 [1-4]",
    titleEn: "MAIN MENU & KEYBOARD SHORTCUTS",
    summary:
      "Navigate the entire board by clicking the menu bar above or pressing keys [1] through [4] on your keyboard.",
    bullets: [
      "[1] 進行中 · ACTIVE (/): Current open discussions & the featured weekly prompt.",
      "[2] 書庫 · ARCHIVES (/topics): Browse all topics and filter [OPEN] vs [CLOSED] threads.",
      "[3] ★ 今週の議題 (/topics/weekly): Jump straight to the pinned Question of the Week.",
      "[4] 管理室 · SYSOP (/admin): Passcode-protected console to broadcast, close, or moderate threads.",
    ],
  },
  {
    code: "03",
    zone: "main",
    titleJp: "通り名 · スレッド内固定ハンドル",
    titleEn: "CHOOSE A UNIFORM CALLSIGN",
    summary:
      "Open any active topic card to read confessions or post your own thoughts in the thread.",
    bullets: [
      "PICK A HANDLE: Before posting in a topic, choose a 通り名 / Callsign (English or Japanese, e.g., NIGHT_OWL or 夜の梟).",
      "STAYS UNIFORM: Once you post in a topic, your callsign locks for that thread so others can follow your replies consistently.",
      "NO IMPERSONATION: Two different visitors cannot claim the same callsign inside the same topic.",
    ],
  },
  {
    code: "04",
    zone: "footer",
    titleJp: "共感と安全 · REACTIONS & REPORTING",
    titleEn: "REACT, REPORT & PRIVACY PROTOCOL",
    summary:
      "Engage with transmissions without creating a profile, while keeping the message base clean.",
    bullets: [
      "REACTIONS: Toggle [+1 共感 · RELATE], [! 本音 · REAL], or [? 深い · DEEP] once per slip via your local token.",
      "REPORTING: Click [通報 / REPORT] on abusive, doxxing, or spam posts to send them to the SysOp moderation queue.",
      "RATE LIMITS: Per-topic limits (5s cooldown, max 3 msgs/min per topic) prevent flood spam.",
    ],
  },
  {
    code: "05",
    zone: "topbar",
    titleJp: "端末設定 · CRT TERMINAL CONTROLS",
    titleEn: "CUSTOMIZE YOUR TERMINAL",
    summary:
      "Adjust display preferences in the top bar or reopen this walkthrough anytime.",
    bullets: [
      "SCANLINES: Toggle [走査線 / SCANLINES: ON/OFF] in the top-right bar to switch CRT scanlines on or off.",
      "REPLAY TOUR: Click [ ? 案内 / TOUR ] in the top bar whenever you want to revisit this guide.",
      "READY: Press [ESC] or click below to enter Paglus匿名.",
    ],
  },
];

interface BbsTourModalProps {
  open: boolean;
  anonToken: string;
  onStepZoneChange: (zone: TourFocusZone | null) => void;
  onClose: () => void;
}

export function BbsTourModal({
  open,
  anonToken,
  onStepZoneChange,
  onClose,
}: BbsTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  useEffect(() => {
    if (!open) {
      onStepZoneChange(null);
      return;
    }
    onStepZoneChange(currentStep.zone);
  }, [open, currentStep.zone, onStepZoneChange]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        if (isLast) {
          onClose();
        } else {
          setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, isLast, onClose]);

  if (!open) return null;

  const progressCells = TOUR_STEPS.map((_, idx) =>
    idx <= stepIndex ? "■" : "□"
  ).join("");

  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/85"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bbs-tour-heading"
        className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="pointer-events-auto w-full max-w-xl border border-phosphor bg-crtblack p-5 sm:p-6">
        {/* Tour Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dimborder pb-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-phosphor">
            <span className="border border-phosphor bg-phosphor px-1.5 py-0.5 text-crtblack">
              GUIDE {currentStep.code}/{String(TOUR_STEPS.length).padStart(2, "0")}
            </span>
            <span>[{progressCells}]</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn-term border border-dimborder bg-crtblack px-2 py-0.5 text-xs font-bold uppercase text-emerald"
          >
            [ SKIP / ESC ]
          </button>
        </div>

        {/* Step Title */}
        <div className="mb-1 text-xs uppercase tracking-wider text-emerald">
          {currentStep.titleJp}
        </div>
        <h2
          id="bbs-tour-heading"
          className="mb-3 font-vt text-3xl uppercase tracking-wide text-phosphor"
        >
          {currentStep.titleEn}
        </h2>

        <p className="mb-4 text-xs leading-relaxed text-phosphor sm:text-sm">
          &gt; {currentStep.summary}
        </p>

        {/* Step Details Box */}
        <ul className="mb-4 space-y-2 border border-forest bg-crtblack p-3.5 text-xs leading-relaxed text-emerald">
          {currentStep.bullets.map((line) => (
            <li key={line} className="flex items-start gap-2">
              <span className="shrink-0 font-bold text-phosphor">*</span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        {/* Local Session Token Note on Step 1 / 4 */}
        {(currentStep.code === "01" || currentStep.code === "04") && (
          <div className="mb-4 border border-dashed border-forest px-3 py-2 text-[11px] text-emerald">
            YOUR LOCAL SESSION ID:{" "}
            <code className="text-phosphor">{anonToken}</code> (stored only in
            this browser)
          </div>
        )}

        {/* Tour Step Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest pt-3">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className="btn-term border border-dimborder bg-crtblack px-3 py-1.5 text-xs font-bold uppercase text-phosphor disabled:opacity-40"
          >
            [ &lt;- BACK ]
          </button>

          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((step, idx) => (
              <button
                key={step.code}
                type="button"
                aria-label={`Jump to tour step ${step.code}`}
                onClick={() => setStepIndex(idx)}
                className={`border px-2 py-0.5 text-[11px] font-bold ${
                  idx === stepIndex
                    ? "border-phosphor bg-phosphor text-crtblack"
                    : "border-forest bg-crtblack text-emerald"
                }`}
              >
                {step.code}
              </button>
            ))}
          </div>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="btn-term border border-phosphor bg-phosphor px-4 py-1.5 text-xs font-bold uppercase text-crtblack"
            >
              [ 完了 · ENTER BOARD -&gt; ]
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setStepIndex((prev) =>
                  Math.min(TOUR_STEPS.length - 1, prev + 1)
                )
              }
              className="btn-term border border-phosphor bg-phosphor px-4 py-1.5 text-xs font-bold uppercase text-crtblack"
            >
              [ NEXT -&gt; ]
            </button>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
