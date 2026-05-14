import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { postsTable } from "./posts";

export const hallOfFameTable = pgTable("hall_of_fame", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").references(() => postsTable.id, { onDelete: "set null" }),
  author: text("author").notNull(),
  caption: text("caption"),
  imageUrl: text("image_url"),
  votes: integer("votes").notNull(),
  weekOf: text("week_of").notNull().unique(),
  archivedAt: timestamp("archived_at", { withTimezone: true }).notNull().defaultNow(),
});

export type HallOfFameEntry = typeof hallOfFameTable.$inferSelect;
