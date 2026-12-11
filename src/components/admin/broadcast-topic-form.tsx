"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBbsToast } from "@/components/bbs/toast-provider";
import type { Topic } from "@/db/schema";

interface BroadcastTopicFormProps {
  onTopicCreated?: (topic: Topic) => void;
  redirectOnSuccess?: boolean;
}

export function BroadcastTopicForm({
  onTopicCreated,
  redirectOnSuccess = false,
}: BroadcastTopicFormProps) {
  const router = useRouter();
  const { showToast } = useBbsToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [expiresLocal, setExpiresLocal] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    let expiresAt: string | null = null;
    if (expiresLocal.trim()) {
      const parsedDate = new Date(expiresLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        showToast("Invalid expiration date/time format.", "error");
        return;
      }
      expiresAt = parsedDate.toISOString();
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          isFeatured,
          expiresAt,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        topic?: Topic;
        error?: string;
      } | null;

      if (!response.ok || !payload?.topic) {
        showToast(payload?.error ?? "Failed to broadcast topic.", "error");
        return;
      }

      setTitle("");
      setDescription("");
      setExpiresLocal("");
      setIsFeatured(false);

      showToast(
        `Topic "${payload.topic.title}" broadcasted to BBS Node 01.`,
        "success"
      );

      onTopicCreated?.(payload.topic);
      if (redirectOnSuccess) {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      showToast("Network error while broadcasting topic.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border border-phosphor bg-crtblack p-5 sm:p-6">
      <h3 className="mb-4 border-b border-forest pb-2 text-xs font-bold uppercase text-phosphor sm:text-sm">
        + BROADCAST NEW DISCUSSION TOPIC
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="new-topic-title"
            className="mb-1 block text-xs font-bold uppercase text-emerald"
          >
            &gt; TOPIC PROMPT / HEADLINE:
          </label>
          <input
            type="text"
            id="new-topic-title"
            required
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
            &gt; SYSTEM CONTEXT / DESCRIPTION:
          </label>
          <textarea
            id="new-topic-desc"
            rows={3}
            required
            maxLength={1000}
            disabled={submitting}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief prompt instructions for anonymous callers..."
            className="w-full border border-dimborder bg-crtblack p-2.5 font-mono text-xs text-phosphor placeholder:text-emerald/50 focus:border-phosphor focus:outline-none sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="new-topic-expires"
            className="mb-1 block text-xs font-bold uppercase text-emerald"
          >
            &gt; AUTO-CLOSE TIMESTAMP (OPTIONAL):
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

          <button
            type="submit"
            disabled={submitting}
            className="btn-term border border-phosphor bg-phosphor px-5 py-2.5 text-xs font-bold uppercase text-crtblack disabled:opacity-60"
          >
            {submitting ? "[ BROADCASTING... ]" : "[ BROADCAST TOPIC -> ]"}
          </button>
        </div>
      </form>
    </section>
  );
}
