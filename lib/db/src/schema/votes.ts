import { pgTable, serial, integer, text, timestamp, unique } from "drizzle-orm/pg-core";
import { postsTable } from "./posts";

export const votesTable = pgTable(
  "votes",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => postsTable.id, { onDelete: "cascade" }),
    voterToken: text("voter_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("uq_votes_post_voter").on(t.postId, t.voterToken)],
);

export type Vote = typeof votesTable.$inferSelect;
