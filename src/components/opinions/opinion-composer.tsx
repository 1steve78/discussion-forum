"use client";

import { useEffect, useRef, useState } from "react";
import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";
import { getOrCreateAnonymousToken } from "@/lib/anonymous-token";
import type { OpinionWithReactions } from "@/types/database";

interface OpinionComposerProps {
  topicId: string;
  isClosed: boolean;
  lockedHandle: string | null;
  defaultHandle: string;
  onOpinionCreated: (
    opinion: OpinionWithReactions,
    lockedHandle: string
  ) => void;
}

const MAX_BYTES = 500;
const MAX_HANDLE_CHARS = 24;

export function OpinionComposer({
  topicId,
  isClosed,
  lockedHandle,
  defaultHandle,
  onOpinionCreated,
}: OpinionComposerProps) {
  const { showToast } = useBbsToast();
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";
  const [draftHandle, setDraftHandle] = useState(defaultHandle);
  const [content, setContent] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const loadedAtRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  if (isClosed) {
    return (
      <div className="mb-8 border border-crtamber bg-crtblack p-5 text-center">
        <div className="mb-2 inline-block border border-crtamber bg-crtblack px-3 py-1 text-xs font-bold uppercase text-crtamber">
          {isJp
            ? "[!] 締切済 · THREAD LOCKED BY SYSOP [CLOSED]"
            : "[!] THREAD LOCKED BY SYSOP [CLOSED]"}
        </div>
        <p className="text-xs text-emerald sm:text-sm">
          {isJp
            ? "書き込みは停止されています。過去の匿名記録は下で閲覧できます。"
            : "Write access disabled for this topic. Existing anonymous transmissions remain readable below."}
        </p>
      </div>
    );
  }

  const activeHandleValue = lockedHandle ?? draftHandle;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedHandle = activeHandleValue.trim();
    if (trimmedHandle.length < 2) {
      showToast("Choose a callsign of at least 2 characters.", "error");
      return;
    }

    const trimmedContent = content.trim();
    if (trimmedContent.length < 3) {
      showToast("Confession must be at least 3 characters.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const anonymousToken = getOrCreateAnonymousToken();
      const response = await fetch(`/api/topics/${topicId}/opinions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: trimmedHandle,
          anonymousToken,
          content: trimmedContent,
          websiteUrl: honeypot,
          formLoadedAt: loadedAtRef.current,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        opinion?: OpinionWithReactions;
        lockedHandle?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.opinion) {
        showToast(
          payload?.error ?? "Transmission rejected by BBS node.",
          "error"
        );
        return;
      }

      const resolvedHandle =
        payload.lockedHandle ?? payload.opinion.authorName;
      onOpinionCreated(payload.opinion, resolvedHandle);
      setContent("");
      loadedAtRef.current = Date.now();
      showToast(
        `Packet ${payload.opinion.slipCode} transmitted as ${resolvedHandle}.`,
        "success"
      );
    } catch {
      showToast("Network error while transmitting packet.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-8 border border-phosphor bg-crtblack p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-forest pb-2.5">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-phosphor sm:text-sm">
          <span className="inline-block h-2 w-2 bg-phosphor" />
          {isJp
            ? "TRANSMIT ANONYMOUS CONFESSION // 匿名投稿"
            : "TRANSMIT ANONYMOUS CONFESSION"}
        </span>
        <span className="text-[11px] uppercase text-emerald">
          NO_LOGIN {"//"} NO_IP_TRACE
        </span>
      </div>

      {/* Honeypot field for bot prevention */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website-url-trap">Leave this field empty</label>
        <input
          type="text"
          id="website-url-trap"
          name="website_url"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {/* Callsign / Uniform Handle Field */}
      <div className="mb-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <label
            htmlFor="callsign-input"
            className="font-bold uppercase text-phosphor"
          >
            {isJp ? "> 通り名 / CALLSIGN:" : "> CALLSIGN / HANDLE:"}
          </label>
          {lockedHandle ? (
            <span className="border border-phosphor bg-crtblack px-2 py-0.5 text-[11px] font-bold uppercase text-phosphor">
              {isJp ? "[固定済 / LOCKED]" : "[LOCKED FOR THIS TOPIC]"}
            </span>
          ) : (
            <span className="text-[11px] uppercase text-emerald">
              {isJp
                ? "スレッド内固定 · STAYS UNIFORM IN THREAD"
                : "STAYS UNIFORM ACROSS ALL YOUR POSTS HERE"}
            </span>
          )}
        </div>
        <input
          type="text"
          id="callsign-input"
          maxLength={MAX_HANDLE_CHARS}
          required
          readOnly={Boolean(lockedHandle)}
          disabled={submitting}
          value={activeHandleValue}
          onChange={(e) => setDraftHandle(e.target.value)}
          placeholder={
            isJp
              ? "例: 夜の梟 / NIGHT_OWL (2-24文字、投稿後固定)"
              : "e.g., NIGHT_OWL (2-24 chars, locked once posted)"
          }
          className={`w-full border bg-crtblack px-3 py-2 font-mono text-xs sm:text-sm focus:outline-none ${
            lockedHandle
              ? "cursor-not-allowed border-phosphor text-phosphor"
              : "border-dimborder text-phosphor placeholder:text-emerald/60 focus:border-phosphor"
          }`}
        />
      </div>

      <label htmlFor="opinion-input" className="sr-only">
        Write your anonymous opinion
      </label>
      <textarea
        id="opinion-input"
        rows={4}
        maxLength={MAX_BYTES}
        required
        value={content}
        disabled={submitting}
        onChange={(e) => setContent(e.target.value)}
        placeholder={
          isJp
            ? "> ここに本音を書き込む... (投稿後、通り名はこのスレッド内で固定されます)"
            : "> ENTER YOUR CONFESSION... (Your callsign stays uniform inside this thread)"
        }
        className="mb-3 w-full resize-y border border-dimborder bg-crtblack p-3.5 font-mono text-xs text-phosphor placeholder:text-emerald/60 focus:border-phosphor focus:outline-none sm:text-sm"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-emerald">
          <span>
            {content.length} / {MAX_BYTES} BYTES
          </span>
          <span>|</span>
          <span className="text-phosphor">[✓] SANITIZED</span>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="btn-term border border-phosphor bg-phosphor px-5 py-2 text-xs font-bold uppercase text-crtblack disabled:opacity-60 sm:text-sm"
        >
          {submitting
            ? isJp
              ? "[ 送信中... ]"
              : "[ TRANSMITTING... ]"
            : isJp
              ? "[ 送信 · TRANSMIT -> ]"
              : "[ TRANSMIT ANONYMOUSLY -> ]"}
        </button>
      </div>
    </form>
  );
}
