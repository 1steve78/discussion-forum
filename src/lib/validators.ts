import { z } from "zod";
import { REACTION_TYPES, TOPIC_STATUSES } from "@/db/schema";
import { sanitizePlainText } from "@/lib/sanitize";

const singleLineText = (min: number, max: number, label: string) =>
  z
    .string()
    .transform((val) => sanitizePlainText(val, { preserveNewlines: false }))
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters.`)
        .max(max, `${label} must be at most ${max} characters.`)
    );

const multiLineText = (min: number, max: number, label: string) =>
  z
    .string()
    .transform((val) => sanitizePlainText(val, { preserveNewlines: true }))
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters.`)
        .max(max, `${label} must be at most ${max} characters.`)
    );

export const anonymousTokenSchema = z
  .string()
  .trim()
  .min(6, "Invalid anonymous token.")
  .max(128, "Invalid anonymous token.")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid anonymous token format.");

export const uuidSchema = z.uuid("Invalid record identifier.");

export const createTopicSchema = z.object({
  title: singleLineText(3, 240, "Topic headline"),
  description: multiLineText(3, 1000, "Topic context"),
  isFeatured: z.boolean().optional().default(false),
  expiresAt: z.iso.datetime({ offset: true }).nullable().optional(),
});

export const createPublicTopicSchema = z.object({
  title: singleLineText(3, 240, "Topic headline"),
  description: multiLineText(3, 1000, "Topic context"),
  expiresAt: z.iso
    .datetime({ offset: true })
    .nullable()
    .optional()
    .refine(
      (value) => !value || new Date(value).getTime() > Date.now(),
      "Auto-close timestamp must be in the future."
    ),
  websiteUrl: z.string().optional().default(""),
  formLoadedAt: z.number().finite().optional(),
});

export const updateTopicSchema = z
  .object({
    title: singleLineText(3, 240, "Topic headline").optional(),
    description: multiLineText(3, 1000, "Topic context").optional(),
    status: z.enum(TOPIC_STATUSES).optional(),
    isFeatured: z.boolean().optional(),
    expiresAt: z.iso.datetime({ offset: true }).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one update field is required.",
  });

export const createOpinionSchema = z.object({
  authorName: singleLineText(2, 24, "Callsign").pipe(
    z
      .string()
      .regex(
        /^[\p{L}\p{N} _.-]+$/u,
        "Callsign may only contain letters, numbers, spaces, '_', '-', or '.'."
      )
  ),
  anonymousToken: anonymousTokenSchema,
  content: multiLineText(3, 500, "Confession"),
  websiteUrl: z.string().optional().default(""),
  formLoadedAt: z.number().finite().optional(),
});

export const toggleReactionSchema = z.object({
  reactionType: z.enum(REACTION_TYPES),
  anonymousToken: anonymousTokenSchema,
});

export const createReportSchema = z.object({
  reason: singleLineText(3, 240, "Violation reason"),
  anonymousToken: anonymousTokenSchema.optional(),
});

export const adminLoginSchema = z.object({
  passcode: z
    .string()
    .min(1, "Passcode is required.")
    .max(200, "Passcode is too long."),
});

export const moderationActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("dismiss_report"),
    reportId: uuidSchema,
  }),
  z.object({
    action: z.literal("approve_opinion"),
    opinionId: uuidSchema,
    reportId: uuidSchema.optional(),
  }),
  z.object({
    action: z.literal("hide_opinion"),
    opinionId: uuidSchema,
    reportId: uuidSchema.optional(),
  }),
  z.object({
    action: z.literal("purge_opinion"),
    opinionId: uuidSchema,
    reportId: uuidSchema.optional(),
  }),
]);

export function formatZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid request payload.";
}
