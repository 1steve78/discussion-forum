"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBbsPreferences } from "@/components/bbs/preferences-provider";
import { useBbsToast } from "@/components/bbs/toast-provider";
import type { Topic } from "@/db/schema";

interface BroadcastTopicFormProps {
  mode?: "sysop" | "public";
  onTopicCreated?: (topic: Topic) => void;
  redirectOnSuccess?: boolean;
}

export function BroadcastTopicForm({
  mode = "sysop",
  onTopicCreated,
  redirectOnSuccess = false,
}: BroadcastTopicFormProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const { jpMode } = useBbsPreferences();
  const isJp = jpMode === "jp";
  const isPublic = mode === "public";

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [expiresLocal, setExpiresLocal] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const loadedAtRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    loadedAtRef.current = Date.now();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    if (trimmedTitle.length < 3) {
      showToast("Topic headline must be at least 3 characters.", "error");
      return;
    }
    if (trimmedDescription.length < 3) {
      showToast("Topic context must be at least 3 characters.", "error");
      return;
    }

    let expiresAt: string | null = null;
    if (expiresLocal.trim()) {
      const parsedDate = new Date(expiresLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        showToast("Invalid expiration date/time format.", "error");
        return;
      }
      if (isPublic && parsedDate.getTime() <= Date.now()) {
        showToast("Auto-close timestamp must be in the future.", "error");
        return;
      }
      expiresAt = parsedDate.toISOString();
    }

    setSubmitting(true);
    try {
      const requestBody = isPublic
        ? {
            title: trimmedTitle,
            description: trimmedDescription,
            expiresAt,
            websiteUrl: honeypot,
            formLoadedAt: loadedAtRef.current,
          }
        : {
            title: trimmedTitle,
            description: trimmedDescription,
            isFeatured,
            expiresAt,
          };

      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const payload = (await response.json().catch(() => null)) as {
        topic?: Topic;
        error?: string;
      } | null;

      if (!response.ok || !payload?.topic) {
        showToast(payload?.error ?? "Failed to create topic.", "error");
        return;
      }

      setTitle("");
      setDescription("");
      setExpiresLocal("");
      setIsFeatured(false);
      setHoneypot("");
      loadedAtRef.current = Date.now();

      showToast(
        isPublic
          ? isJp
            ? `新規スレッド「${payload.topic.title}」を開設しました。`
            : `Discussion "${payload.topic.title}" opened on BBS Node 01.`
          : `Topic "${payload.topic.title}" broadcasted to BBS Node 01.`,
        "success"
      );

      onTopicCreated?.(payload.topic);
      if (redirectOnSuccess) {
        router.push(isPublic ? `/topics/${payload.topic.id}` : "/admin");
      }
      router.refresh();
    } catch {
      showToast("Network error while creating topic.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border border-phosphor bg-crtblack p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-forest pb-2">
        <h3 className="text-xs font-bold uppercase text-phosphor sm:text-sm">
          {isPublic
            ? isJp
              ? "+ 新規ディスカッション作成 // START DISCUSSION TOPIC"
              : "+ START NEW DISCUSSION TOPIC"
            : "+ BROADCAST NEW DISCUSSION TOPIC"}
        </h3>
        {isPublic && (
          <span className="text-[11px] uppercase text-emerald">
            {isJp ? "管理権限不要 · 最大5件/時" : "OPEN_ACCESS · MAX 5/HR"}
          </span>
        )}
      </div>

      {isPublic && (
        <p className="mb-4 border border-forest bg-crtblack p-3 text-xs leading-relaxed text-emerald">
          &gt;{" "}
          {isJp
            ? "管理パスワードなしで新しい議題スレッドを立ち上げられます（今週の議題ピン留め・削除・管理機能はSysOp専用）。"
            : "Anyone can open a new discussion topic without SysOp login. Topics publish immediately; featuring (QOTW), closing, and moderation remain SysOp-only."}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isPublic && (
          <div className="hidden" aria-hidden="true">
            <label htmlFor="topic-website-url-trap">
              Leave this field empty
            </label>
            <input
              type="text"
              id="topic-website-url-trap"
              name="website_url"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>
        )}

        <div>
          <label
            htmlFor="new-topic-title"
            className="mb-1 block text-xs font-bold uppercase text-emerald"
          >
            &gt;{" "}
            {isPublic && isJp
              ? "議題タイトル / TOPIC HEADLINE:"
              : "TOPIC PROMPT / HEADLINE:"}
          </label>
          <input
            type="text"
            id="new-topic-title"
            required
            minLength={3}
            maxLength={240}
            disabled={submitting}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., What is a truth you realized way too late in life?"
            className="w-full border border-dimborder bg-crtblack p-2.5 font-mono text-sm text-phosphor placeholder:text-emerald/50 focus:border-phosphor focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="new-topic-desc"
            className="mb-1 block text-xs font-bold uppercase text-emerald"
          >
            &gt;{" "}
            {isPublic && isJp
              ? "詳細説明 / DISCUSSION CONTEXT:"
              : isPublic
                ? "DISCUSSION CONTEXT / DESCRIPTION:"
                : "SYSTEM CONTEXT / DESCRIPTION:"}
          </label>
          <textarea
            id="new-topic-desc"
            rows={3}
            required
            minLength={3}
            maxLength={1000}
            disabled={submitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief prompt instructions or framing for anonymous callers..."
            className="w-full border border-dimborder bg-crtblack p-2.5 font-mono text-xs text-phosphor placeholder:text-emerald/50 focus:border-phosphor focus:outline-none sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="new-topic-expires"
            className="mb-1 block text-xs font-bold uppercase text-emerald"
          >
            &gt;{" "}
            {isPublic && isJp
              ? "自動締切日時（任意） / AUTO-CLOSE (OPTIONAL):"
              : "AUTO-CLOSE TIMESTAMP (OPTIONAL):"}
          </label>
          <input
            type="datetime-local"
            id="new-topic-expires"
            disabled={submitting}
            value={expiresLocal}
            onChange={(e) => setExpiresLocal(e.target.value)}
            className="w-full border border-dimborder bg-crtblack p-2 font-mono text-xs text-phosphor focus:border-phosphor focus:outline-none sm:w-auto sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          {isPublic ? (
            <span className="text-[11px] uppercase text-emerald">
              {isJp
                ? "公開スレッドとして即時掲載 // PUBLIC_TOPIC"
                : "NO_LOGIN_REQUIRED // SANITIZED PLAIN TEXT"}
            </span>
          ) : (
            <label className="inline-flex cursor-pointer select-none items-center gap-2 text-xs text-phosphor">
              <input
                type="checkbox"
                checked={isFeatured}
                disabled={submitting}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-phosphor"
              />
              <span>
                PIN AS <strong>* QUESTION OF THE WEEK</strong>
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-term border border-phosphor bg-phosphor px-5 py-2.5 text-xs font-bold uppercase text-crtblack disabled:opacity-60"
          >
            {isPublic
              ? submitting
                ? isJp
                  ? "[ 作成中... ]"
                  : "[ OPENING... ]"
                : isJp
                  ? "[ スレッド開設 -> ]"
                  : "[ OPEN TOPIC -> ]"
              : submitting
                ? "[ BROADCASTING... ]"
                : "[ BROADCAST TOPIC -> ]"}
          </button>
        </div>
      </form>
    </section>
  );
}
