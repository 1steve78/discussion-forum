"use client";

import { useEffect, useState } from "react";
import {
  CRT_THEME_OPTIONS,
  type CrtTheme,
  useBbsPreferences,
} from "@/components/bbs/preferences-provider";

const THEME_SWATCH_STYLE: Record<
  CrtTheme,
  { bg: string; accent: string }
> = {
  green: { bg: "#000000", accent: "#00ff1a" },
  amber: { bg: "#000000", accent: "#ffb000" },
  cyan: { bg: "#000000", accent: "#00f0ff" },
  "pookie-dark": { bg: "#000000", accent: "#ff66b2" },
  "pookie-light": { bg: "#ffffff", accent: "#e60073" },
  newsprint: { bg: "#f2ece0", accent: "#c94a29" },
};

export type TourFocusZone = "masthead" | "nav" | "main" | "footer" | "topbar";

interface TourStep {
  code: string;
  zone: TourFocusZone;
  titleJp: string;
  titleEn: string;
  summaryJp: string;
  summaryEn: string;
  bulletsJp: readonly string[];
  bulletsEn: readonly string[];
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    code: "01",
    zone: "masthead",
    titleJp: "ようこそ · Paglus匿名へ",
    titleEn: "WELCOME TO Paglus匿名 (BBS NODE 01)",
    summaryJp:
      "Paglus匿名は登録不要の匿名掲示板です。アカウントもプロフィールもありません。話題と本音だけの空間です。",
    summaryEn:
      "Paglus匿名 is an account-free anonymous bulletin board. No profiles, no social graph—just open topics and unfiltered thoughts.",
    bulletsJp: [
      "登録不要 (NO REGISTRATION): ログインなしで閲覧・投稿できます。",
      "匿名トークン (ANONYMOUS TOKEN): ブラウザ内の識別子が重複投票のみを防止します。",
      "安全設計 (SANITIZED): すべての投稿文はHTML・スクリプト除去済みで表示されます。",
    ],
    bulletsEn: [
      "NO REGISTRATION: Anyone can browse and join discussions immediately.",
      "ANONYMOUS TOKEN: A local browser hash (shown in the footer) prevents duplicate votes without tracking identity.",
      "PLAIN-TEXT SAFE: All submissions are sanitized against HTML and script injection.",
    ],
  },
  {
    code: "02",
    zone: "nav",
    titleJp: "案内 · コマンド操作 [1-5]",
    titleEn: "MAIN MENU & KEYBOARD SHORTCUTS",
    summaryJp:
      "上のメニューをクリックするか、キーボードの [1]〜[5] を押して各エリアへ移動できます。",
    summaryEn:
      "Navigate the entire site by clicking the menu bar above or pressing keys [1] through [5] on your keyboard.",
    bulletsJp: [
      "[1] 進行中 · ACTIVE (/): 公開中のスレッド一覧と今週の議題。",
      "[2] 書庫 · ARCHIVES (/topics): 公開中・締切済みの全スレッドを検索。",
      "[3] ★ 今週の議題 (/topics/weekly): 注目の討論トピックへ直接移動。",
      "[4] + 新規話題 (/topics/new): 管理者権限なしで新しい議論スレッドを開設。",
      "[5] 管理室 (/admin): 管理者専用のピン留め・締切・削除・通報審査室。",
    ],
    bulletsEn: [
      "[1] ACTIVE_TOPICS (/): Open discussions and the featured weekly prompt.",
      "[2] ALL_ARCHIVES (/topics): Browse every topic and filter [OPEN] vs [CLOSED] threads.",
      "[3] * WEEKLY (/topics/weekly): Jump straight to the pinned Question of the Week.",
      "[4] + NEW_TOPIC (/topics/new): Start a new discussion publicly without admin access.",
      "[5] SYSOP_ADMIN (/admin): Passcode-protected console to pin QOTW, close, or moderate.",
    ],
  },
  {
    code: "03",
    zone: "main",
    titleJp: "通り名 · スレッド内固定ハンドル",
    titleEn: "CHOOSE A UNIFORM CALLSIGN",
    summaryJp:
      "スレッドを開いて自分の意見を投稿する際、最初に「通り名 / Callsign」を決めます。",
    summaryEn:
      "Open any active topic card to read slips or transmit your own response in the thread.",
    bulletsJp: [
      "通り名設定 (PICK HANDLE): 日本語・英語どちらでも 2〜24 文字で設定可能。",
      "スレッド内固定 (UNIFORM): 一度投稿すると、そのスレッド内では同じ名前が自動固定されます。",
      "なりすまし防止: 同じスレッド内で他の人が使っている名前は重複取得できません。",
    ],
    bulletsEn: [
      "PICK A HANDLE: Choose a callsign (2-24 chars, English or Japanese, e.g., NIGHT_OWL).",
      "STAYS UNIFORM: Once posted, your callsign locks for that thread so readers can follow your replies consistently.",
      "NO IMPERSONATION: Two different visitors cannot claim the same callsign inside the same thread.",
    ],
  },
  {
    code: "04",
    zone: "footer",
    titleJp: "共感と安全 · REACTIONS & SAFETY",
    titleEn: "REACTIONS, REPORTING & RATE LIMITS",
    summaryJp:
      "アカウントなしでリアクションを送り、不適切な投稿は管理室へ通報できます。",
    summaryEn:
      "React to transmissions without an account, while keeping the board clean with reporting and spam protection.",
    bulletsJp: [
      "リアクション: [+1 共感] / [! 本音] / [? 深い] を各投稿につき1回ずつ切替可能。",
      "通報機能: 荒らし・個人情報晒しは [通報] ボタンから管理室キューへ送信。",
      "連投制限: スレッドごとに5秒待機・1分あたり3件までの制限でスパムを防止。",
    ],
    bulletsEn: [
      "REACTIONS: Toggle [+1 RELATE], [! REAL], or [? DEEP] once per slip via your local token.",
      "REPORTING: Click [REPORT] on spam, doxxing, or abuse to route it to the SysOp queue.",
      "RATE LIMITS: Per-topic limits (5s cooldown, max 3 msgs/min per topic) stop flood spam.",
    ],
  },
  {
    code: "05",
    zone: "topbar",
    titleJp: "端末設定 · THEME, JP & CRT CONTROLS",
    titleEn: "THEMES, LANGUAGE & CRT CONTROLS",
    summaryJp:
      "上部のコントロールバーから、画面配色・日本語表記の量・走査線をいつでも変更できます。",
    summaryEn:
      "Customize your CRT color theme, Japanese styling density, and scanlines anytime from the top control bar.",
    bulletsJp: [
      "配色テーマ (THEMES): 緑P31 / 琥珀P3 / 蒼98 / ぴん黒 / ぴん白 / 新聞紙 の6種を切替可能。",
      "日本語表示 (JP: ON/OFF): 日本語アクセント多め (JP: ON) と英語中心 (JP: OFF) を即時切替。",
      "走査線 & 案内: 走査線ON/OFFや [? 案内] ボタンでいつでもこのガイドを再表示できます。",
    ],
    bulletsEn: [
      "THEMES: Switch between [GREEN], [AMBER], [CYAN], [POOKIE_B], [POOKIE_W], and [GAZETTE] (Vintage Newsprint).",
      "JAPANESE DENSITY: Toggle [JP: ON / OFF] to switch between full Japanese BBS flavor and clean English.",
      "SCANLINES & TOUR: Toggle CRT scanlines or click [? TOUR] anytime to replay this guide.",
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
  const { theme, jpMode, setTheme, toggleJpMode } = useBbsPreferences();
  const [stepIndex, setStepIndex] = useState(0);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const isJp = jpMode === "jp";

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

  const bullets = isJp ? currentStep.bulletsJp : currentStep.bulletsEn;

  return (
    <>
      <div
        className="crt-backdrop fixed inset-0 z-30"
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
          {isJp && (
            <div className="mb-1 text-xs uppercase tracking-wider text-emerald">
              {currentStep.titleJp}
            </div>
          )}
          <h2
            id="bbs-tour-heading"
            className="mb-3 font-vt text-3xl uppercase tracking-wide text-phosphor"
          >
            {currentStep.titleEn}
          </h2>

          <p className="mb-4 text-xs leading-relaxed text-phosphor sm:text-sm">
            &gt; {isJp ? currentStep.summaryJp : currentStep.summaryEn}
          </p>

          {/* Step Details Box */}
          <ul className="mb-4 space-y-2 border border-forest bg-crtblack p-3.5 text-xs leading-relaxed text-emerald">
            {bullets.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span className="shrink-0 font-bold text-phosphor">*</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {/* Local Session Token Note on Step 1 / 4 */}
          {(currentStep.code === "01" || currentStep.code === "04") && (
            <div className="mb-4 border border-dashed border-forest px-3 py-2 text-[11px] text-emerald">
              {isJp ? "ローカル識別子: " : "YOUR LOCAL SESSION ID: "}
              <code className="text-phosphor">{anonToken}</code>{" "}
              {isJp
                ? "(このブラウザ内のみに保存)"
                : "(stored only in this browser)"}
            </div>
          )}

          {/* Live Interactive Theme & JP Density Picker on Step 05 */}
          {currentStep.code === "05" && (
            <div className="mb-4 space-y-3 border border-dimborder bg-crtblack p-3.5">
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase text-phosphor">
                  &gt; {isJp ? "配色テーマ選択 // SELECT CRT THEME:" : "SELECT CRT THEME:"}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CRT_THEME_OPTIONS.map((opt) => {
                    const active = theme === opt.id;
                    const swatch = THEME_SWATCH_STYLE[opt.id];
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTheme(opt.id)}
                        className={`btn-term flex items-center justify-between border px-3 py-2 text-xs font-bold uppercase ${
                          active
                            ? "border-phosphor bg-phosphor text-crtblack"
                            : "border-dimborder bg-crtblack text-phosphor"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="inline-flex h-3.5 w-3.5 items-center justify-center border border-current"
                            style={{ backgroundColor: swatch.bg }}
                            aria-hidden="true"
                          >
                            <span
                              className="inline-block h-1.5 w-1.5"
                              style={{ backgroundColor: swatch.accent }}
                            />
                          </span>
                          <span>{isJp ? opt.jpLabel : opt.shortLabel}</span>
                        </span>
                        <span>{active ? "[✓]" : "[ ]"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-forest pt-3">
                <div className="mb-2 text-[11px] font-bold uppercase text-phosphor">
                  &gt;{" "}
                  {isJp
                    ? "日本語アクセント // JAPANESE VIBE:"
                    : "JAPANESE STYLING LEVEL:"}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={isJp}
                    onClick={() => {
                      if (!isJp) toggleJpMode();
                    }}
                    className={`btn-term border px-3 py-2 text-xs font-bold uppercase ${
                      isJp
                        ? "border-phosphor bg-phosphor text-crtblack"
                        : "border-dimborder bg-crtblack text-phosphor"
                    }`}
                  >
                    [ JP: ON (日本語BBS) ]
                  </button>
                  <button
                    type="button"
                    aria-pressed={!isJp}
                    onClick={() => {
                      if (isJp) toggleJpMode();
                    }}
                    className={`btn-term border px-3 py-2 text-xs font-bold uppercase ${
                      !isJp
                        ? "border-phosphor bg-phosphor text-crtblack"
                        : "border-dimborder bg-crtblack text-phosphor"
                    }`}
                  >
                    [ JP: OFF (ENGLISH) ]
                  </button>
                </div>
              </div>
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
                {isJp ? "[ 完了 · ENTER BOARD -> ]" : "[ FINISH · ENTER -> ]"}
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
