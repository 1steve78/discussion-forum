export {
  REACTION_TYPES,
  REPORT_STATUSES,
  TOPIC_STATUSES,
  type NewOpinion,
  type NewReaction,
  type NewReport,
  type NewTopic,
  type NewTopicHandle,
  type Opinion,
  type Reaction,
  type ReactionType,
  type Report,
  type ReportStatus,
  type Topic,
  type TopicHandle,
  type TopicStatus,
} from "@/db/schema";

import type { Opinion, ReactionType, Topic } from "@/db/schema";

export interface TopicWithCount extends Topic {
  opinionCount: number;
}

export type ReactionCounts = Record<ReactionType, number>;

export interface OpinionWithReactions extends Opinion {
  reactionCounts: ReactionCounts;
  viewerReactions: ReactionType[];
}
