import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { anonRole, authenticatedRole } from "drizzle-orm/supabase";

export const TOPIC_STATUSES = ["active", "closed"] as const;
export type TopicStatus = (typeof TOPIC_STATUSES)[number];

export const REACTION_TYPES = ["relate", "real", "deep"] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];

export const REPORT_STATUSES = ["pending", "reviewed", "dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    topicNumber: varchar("topic_number", { length: 8 }).notNull().default("01"),
    title: varchar("title", { length: 240 }).notNull(),
    description: text("description").notNull().default(""),
    status: text("status").$type<TopicStatus>().notNull().default("active"),
    isFeatured: boolean("is_featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("idx_topics_status_created").on(table.status, table.createdAt),
    index("idx_topics_featured")
      .on(table.isFeatured)
      .where(sql`${table.isFeatured} = true`),
    check("topics_status_check", sql`status in ('active', 'closed')`),
    pgPolicy("Public can read topics", {
      as: "permissive",
      for: "select",
      to: [anonRole, authenticatedRole],
      using: sql`true`,
    }),
  ]
).enableRLS();

export const opinions = pgTable(
  "opinions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    authorName: varchar("author_name", { length: 32 })
      .notNull()
      .default("ANONYMOUS"),
    slipCode: varchar("slip_code", { length: 16 })
      .notNull()
      .default(
        sql`'#ANON-' || lpad((floor(1000 + random() * 9000))::int::text, 4, '0')`
      ),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    isApproved: boolean("is_approved").notNull().default(true),
  },
  (table) => [
    index("idx_opinions_topic_approved_created").on(
      table.topicId,
      table.isApproved,
      table.createdAt
    ),
    check(
      "opinions_author_name_length_check",
      sql`char_length(author_name) between 2 and 32`
    ),
    check(
      "opinions_content_length_check",
      sql`char_length(content) between 3 and 500`
    ),
    pgPolicy("Public can read approved opinions", {
      as: "permissive",
      for: "select",
      to: [anonRole, authenticatedRole],
      using: sql`is_approved = true`,
    }),
  ]
).enableRLS();

export const topicHandles = pgTable(
  "topic_handles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    topicId: uuid("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "cascade" }),
    anonymousToken: varchar("anonymous_token", { length: 128 }).notNull(),
    authorName: varchar("author_name", { length: 32 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("topic_handles_topic_token_unique").on(
      table.topicId,
      table.anonymousToken
    ),
    uniqueIndex("topic_handles_topic_name_unique").on(
      table.topicId,
      sql`lower(${table.authorName})`
    ),
    check(
      "topic_handles_name_length_check",
      sql`char_length(author_name) between 2 and 32`
    ),
  ]
).enableRLS();

export const reactions = pgTable(
  "reactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    opinionId: uuid("opinion_id")
      .notNull()
      .references(() => opinions.id, { onDelete: "cascade" }),
    reactionType: varchar("reaction_type", { length: 32 })
      .$type<ReactionType>()
      .notNull(),
    anonymousToken: varchar("anonymous_token", { length: 128 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_reactions_opinion").on(table.opinionId),
    uniqueIndex("reactions_opinion_type_token_unique").on(
      table.opinionId,
      table.reactionType,
      table.anonymousToken
    ),
    check(
      "reactions_type_check",
      sql`reaction_type in ('relate', 'real', 'deep')`
    ),
  ]
).enableRLS();

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    opinionId: uuid("opinion_id")
      .notNull()
      .references(() => opinions.id, { onDelete: "cascade" }),
    reason: varchar("reason", { length: 240 }).notNull(),
    anonymousToken: varchar("anonymous_token", { length: 128 }),
    status: text("status").$type<ReportStatus>().notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_reports_status_created").on(table.status, table.createdAt),
    check(
      "reports_reason_length_check",
      sql`char_length(reason) between 3 and 240`
    ),
    check(
      "reports_status_check",
      sql`status in ('pending', 'reviewed', 'dismissed')`
    ),
  ]
).enableRLS();

export const topicsRelations = relations(topics, ({ many }) => ({
  opinions: many(opinions),
  handles: many(topicHandles),
}));

export const topicHandlesRelations = relations(topicHandles, ({ one }) => ({
  topic: one(topics, {
    fields: [topicHandles.topicId],
    references: [topics.id],
  }),
}));

export const opinionsRelations = relations(opinions, ({ one, many }) => ({
  topic: one(topics, {
    fields: [opinions.topicId],
    references: [topics.id],
  }),
  reactions: many(reactions),
  reports: many(reports),
}));

export const reactionsRelations = relations(reactions, ({ one }) => ({
  opinion: one(opinions, {
    fields: [reactions.opinionId],
    references: [opinions.id],
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  opinion: one(opinions, {
    fields: [reports.opinionId],
    references: [opinions.id],
  }),
}));

export type Topic = typeof topics.$inferSelect;
export type NewTopic = typeof topics.$inferInsert;
export type TopicHandle = typeof topicHandles.$inferSelect;
export type NewTopicHandle = typeof topicHandles.$inferInsert;
export type Opinion = typeof opinions.$inferSelect;
export type NewOpinion = typeof opinions.$inferInsert;
export type Reaction = typeof reactions.$inferSelect;
export type NewReaction = typeof reactions.$inferInsert;
export type Report = typeof reports.$inferSelect;
export type NewReport = typeof reports.$inferInsert;
