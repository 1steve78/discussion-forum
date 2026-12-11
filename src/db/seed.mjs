import { createRequire } from "node:module";
import postgres from "postgres";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

const SEED_TOPICS = [
  {
    topicNumber: "01",
    title: "What is something you wish you could tell someone?",
    description:
      "An unsent letter, a quiet apology, a secret gratitude, or a truth you have carried for years. Transmit it into the message base without attaching your name.",
    status: "active",
    isFeatured: true,
    expiresOffsetDays: 6,
    opinions: [
      {
        authorName: "COAST_DRIFTER",
        slipCode: "#ANON-1042",
        content:
          "I still check your old blog every few months just to see if you finally moved to the coast like you always talked about. I hope you are happier there than we were here.",
        token: "seed_tok_1042",
        reactions: { relate: 18, real: 11, deep: 9 },
      },
      {
        authorName: "QUIET_SON",
        slipCode: "#ANON-1039",
        content:
          "To my dad: I know you worked double shifts for fifteen years so I wouldn't have to worry about tuition. I'm terrible at saying thank you in person, so I'm writing it into the void.",
        token: "seed_tok_1039",
        reactions: { relate: 34, real: 27, deep: 14 },
      },
      {
        authorName: "PARKED_CAR",
        slipCode: "#ANON-1031",
        content:
          "I didn't actually forget about our dinner plans three years ago. I was having a panic attack in my parked car two blocks away and was too ashamed to admit it.",
        token: "seed_tok_1031",
        reactions: { relate: 22, real: 19, deep: 8 },
      },
      {
        authorName: "NIGHT_SHIFT",
        slipCode: "#ANON-1024",
        content:
          "You are not nearly as subtle as you think when you take credit for our team's late-night work in front of management. Everyone notices.",
        token: "seed_tok_1024",
        reactions: { relate: 15, real: 21, deep: 2 },
        reportReason: "Off-Topic / Corrupted Data",
      },
    ],
  },
  {
    topicNumber: "02",
    title: "Is college actually preparing us for life?",
    description:
      "Debt, credentials, friendships, outdated syllabi, or life-changing mentorship—be honest about what higher education actually gave you.",
    status: "active",
    isFeatured: false,
    expiresOffsetDays: 5,
    opinions: [
      {
        authorName: "SLEEP_4HR",
        slipCode: "#ANON-0988",
        content:
          "College taught me how to survive on 4 hours of sleep and decode vague instructions from authority figures. Honestly, that turned out to be 90% of corporate life.",
        token: "seed_tok_0988",
        reactions: { relate: 29, real: 24, deep: 6 },
        reportReason: "Spam or Automated Bot",
      },
      {
        authorName: "DORM_WALLS",
        slipCode: "#ANON-0975",
        content:
          "The classes were mostly outdated, but living away from home with people from completely different backgrounds grew me up faster than anything else could have.",
        token: "seed_tok_0975",
        reactions: { relate: 19, real: 16, deep: 12 },
      },
      {
        authorName: "TAX_ZERO",
        slipCode: "#ANON-0960",
        content:
          "Nobody teaches you how taxes, leases, burnout, or negotiating a salary work. We memorized theory for four years and walked out financially illiterate.",
        token: "seed_tok_0960",
        reactions: { relate: 41, real: 33, deep: 11 },
      },
    ],
  },
  {
    topicNumber: "03",
    title: "What is an unpopular opinion you stand by?",
    description:
      "Say the quiet part out loud. No clout chasing, no profile karma to protect—just defend your honest stance.",
    status: "active",
    isFeatured: false,
    expiresOffsetDays: 4,
    opinions: [
      {
        authorName: "OFFLINE_99",
        slipCode: "#ANON-0891",
        content:
          "Constant availability via smartphones has ruined friendship. Being reachable 24/7 makes people treat real conversations like a chore.",
        token: "seed_tok_0891",
        reactions: { relate: 26, real: 19, deep: 15 },
      },
      {
        authorName: "PODCAST_ZERO",
        slipCode: "#ANON-0884",
        content:
          'Most "hustle culture" advice is just survivorship bias dressed up in a podcast microphone.',
        token: "seed_tok_0884",
        reactions: { relate: 31, real: 28, deep: 7 },
      },
      {
        authorName: "VHS_TAPES",
        slipCode: "#ANON-0872",
        content:
          "Rewatching old comfort movies is way more restorative than forcing yourself to keep up with ten new prestige TV shows every month.",
        token: "seed_tok_0872",
        reactions: { relate: 38, real: 14, deep: 5 },
      },
    ],
  },
  {
    topicNumber: "00",
    title: "What small habit keeps you sane when everything feels chaotic?",
    description:
      "Archived thread from last week's message base. Read-only preservation of community responses.",
    status: "closed",
    isFeatured: false,
    expiresOffsetDays: null,
    opinions: [
      {
        authorName: "POUR_OVER",
        slipCode: "#ANON-0512",
        content:
          "Making pour-over coffee in complete silence before checking my phone. Ten minutes where nobody wants anything from me.",
        token: "seed_tok_0512",
        reactions: { relate: 45, real: 22, deep: 13 },
      },
      {
        authorName: "NIGHT_WALK",
        slipCode: "#ANON-0499",
        content:
          "Walking at night with no headphones on, just listening to wind in the trees and distant traffic.",
        token: "seed_tok_0499",
        reactions: { relate: 31, real: 19, deep: 24 },
      },
    ],
  },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("Missing DATABASE_URL in .env.local");
    process.exit(1);
  }

  const sql = postgres(url, { prepare: false });

  try {
    const [{ count }] = await sql`select count(*)::int as count from topics`;
    if (count > 0) {
      console.log(`Database already has ${count} topic(s); skipping seed.`);
      return;
    }

    await sql.begin(async (tx) => {
      for (const item of SEED_TOPICS) {
        const expiresAt =
          item.expiresOffsetDays === null
            ? null
            : new Date(
                Date.now() + item.expiresOffsetDays * 24 * 60 * 60 * 1000
              ).toISOString();

        const [topic] = await tx`
          insert into topics (topic_number, title, description, status, is_featured, expires_at)
          values (${item.topicNumber}, ${item.title}, ${item.description}, ${item.status}, ${item.isFeatured}, ${expiresAt})
          returning id
        `;

        for (const op of item.opinions) {
          await tx`
            insert into topic_handles (topic_id, anonymous_token, author_name)
            values (${topic.id}, ${op.token}, ${op.authorName})
          `;

          const [opinion] = await tx`
            insert into opinions (topic_id, author_name, slip_code, content, is_approved)
            values (${topic.id}, ${op.authorName}, ${op.slipCode}, ${op.content}, true)
            returning id
          `;

          for (const [reactionType, total] of Object.entries(op.reactions)) {
            for (let i = 0; i < total; i += 1) {
              await tx`
                insert into reactions (opinion_id, reaction_type, anonymous_token)
                values (${opinion.id}, ${reactionType}, ${`seed_${reactionType}_${i}`})
              `;
            }
          }

          if (op.reportReason) {
            await tx`
              insert into reports (opinion_id, reason, anonymous_token, status)
              values (${opinion.id}, ${op.reportReason}, 'seed_reporter', 'pending')
            `;
          }
        }
      }
    });

    console.log("Seeded BBS Node 01 with 4 topics, opinions, reactions, and 2 sample reports.");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
