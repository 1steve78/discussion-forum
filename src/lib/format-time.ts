import type { TopicStatus } from "@/db/schema";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function formatShortDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "2-digit",
  });
}

/**
 * Formats a creation timestamp into a concise BBS relative label.
 */
export function formatStartedLabel(
  isoTimestamp: string,
  nowMs = Date.now()
): string {
  const createdMs = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(createdMs)) return "Started recently";

  const diffMs = Math.max(0, nowMs - createdMs);
  if (diffMs < MINUTE_MS) return "Started just now";
  if (diffMs < HOUR_MS) {
    const mins = Math.floor(diffMs / MINUTE_MS);
    return `Started ${mins} min${mins === 1 ? "" : "s"} ago`;
  }
  if (diffMs < DAY_MS) {
    const hours = Math.floor(diffMs / HOUR_MS);
    return hours < 6 ? "Started today" : `Started ${hours} hours ago`;
  }
  const days = Math.floor(diffMs / DAY_MS);
  if (days === 1) return "Started yesterday";
  if (days < 7) return `Started ${days} days ago`;
  if (days < 14) return "Started last week";
  return `Started ${formatShortDate(new Date(createdMs))}`;
}

/**
 * Formats topic expiration or closed state for BBS thread cards and headers.
 */
export function formatExpiresLabel(
  status: TopicStatus,
  expiresAt: string | null,
  nowMs = Date.now()
): string {
  if (expiresAt) {
    const expiresMs = new Date(expiresAt).getTime();
    if (Number.isFinite(expiresMs)) {
      if (expiresMs <= nowMs) {
        return "Expired / Archived";
      }
      if (status === "closed") {
        return "Closed by SysOp";
      }
      const remainingMs = expiresMs - nowMs;
      if (remainingMs < HOUR_MS) {
        return "Closes soon";
      }
      if (remainingMs < DAY_MS) {
        const hours = Math.ceil(remainingMs / HOUR_MS);
        return `Closes in ${hours} hour${hours === 1 ? "" : "s"}`;
      }
      const days = Math.ceil(remainingMs / DAY_MS);
      return `Closes in ${days} day${days === 1 ? "" : "s"}`;
    }
  }

  return status === "closed" ? "Closed by SysOp" : "Open-ended";
}

/**
 * Formats an individual slip or report timestamp relative to now.
 */
export function formatRelativeTime(
  isoTimestamp: string,
  nowMs = Date.now()
): string {
  const targetMs = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(targetMs)) return "Recently";

  const diffMs = Math.max(0, nowMs - targetMs);
  if (diffMs < MINUTE_MS) return "Just now";
  if (diffMs < HOUR_MS) {
    const mins = Math.floor(diffMs / MINUTE_MS);
    return `${mins} min${mins === 1 ? "" : "s"} ago`;
  }
  if (diffMs < DAY_MS) {
    const hours = Math.floor(diffMs / HOUR_MS);
    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  }
  const days = Math.floor(diffMs / DAY_MS);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatShortDate(new Date(targetMs));
}
