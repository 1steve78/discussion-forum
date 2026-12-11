"use client";

import { useEffect, useState } from "react";

const VIOLATION_OPTIONS = [
  {
    value: "Personal Information / Doxxing",
    label: "[01] 個人情報晒し / DOXXING",
  },
  {
    value: "Spam or Automated Bot",
    label: "[02] スパム・BOT / SPAM",
  },
  {
    value: "Hate Speech or Harassment",
    label: "[03] 誹謗中傷 / HARASSMENT",
  },
  {
    value: "Off-Topic / Corrupted Data",
    label: "[04] スレ違い / OFF-TOPIC",
  },
] as const;

interface ReportSlipModalProps {
  target: { opinionId: string; slipCode: string } | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (opinionId: string, reason: string) => void;
}

export function ReportSlipModal({
  target,
  submitting,
  onClose,
  onSubmit,
}: ReportSlipModalProps) {
  const [reason, setReason] = useState<string>(VIOLATION_OPTIONS[0].value);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-heading"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/90 p-4"
    >
      <div className="w-full max-w-md border border-crtred bg-crtblack p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b border-crtred pb-2.5">
          <div className="flex items-center gap-2 text-sm font-bold tracking-wider text-crtred">
            <span>[!]</span>
            <h3 id="report-modal-heading">管理室へ通報 // FLAG FOR SYSOP</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-term-danger border border-crtred bg-crtblack px-2 py-0.5 text-xs font-bold text-crtred"
          >
            [ESC]
          </button>
        </div>

        <p className="mb-3 text-xs leading-relaxed text-emerald">
          TRANSMITTING REPORT FOR SLIP{" "}
          <span className="font-bold text-phosphor">{target.slipCode}</span>.
          Flagged logs are queued for SysOp inspection to prevent doxxing, spam,
          or targeted abuse.
        </p>

        <label
          htmlFor="report-reason"
          className="mb-1.5 block text-xs font-bold uppercase text-phosphor"
        >
          &gt; SELECT VIOLATION CODE:
        </label>
        <select
          id="report-reason"
          value={reason}
          disabled={submitting}
          onChange={(e) => setReason(e.target.value)}
          className="mb-4 w-full border border-dimborder bg-crtblack p-2.5 font-mono text-xs text-phosphor focus:border-phosphor focus:outline-none sm:text-sm"
        >
          {VIOLATION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="btn-term border border-dimborder bg-crtblack px-3 py-2 text-xs font-bold uppercase text-emerald"
          >
            [ ABORT ]
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onSubmit(target.opinionId, reason)}
            className="btn-term-danger border border-crtred bg-crtblack px-4 py-2 text-xs font-bold uppercase text-crtred disabled:opacity-60"
          >
            {submitting ? "[ SENDING... ]" : "[ TRANSMIT REPORT -> ]"}
          </button>
        </div>
      </div>
    </div>
  );
}
