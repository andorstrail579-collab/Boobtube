import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const CATEGORIES = ["boobs", "butts", "vaginas"] as const;
export type Category = typeof CATEGORIES[number];

export const postsTable = pgTable("posts", {
  id: serial("id").primaryKey(),
  author: text("author").notNull(),
  caption: text("caption"),
  imageUrl: text("image_url"),
  category: text("category").notNull().default("boobs"),
  votes: integer("votes").notNull().default(0),
  weekOf: text("week_of").notNull(),
  flagged: boolean("flagged").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPostSchema = createInsertSchema(postsTable).omit({
  id: true,
  votes: true,
  flagged: true,
  createdAt: true,
});

export type InsertPost = z.infer<typeof insertPostSchema>;
export type Post = typeof postsTable.$inferSelect;
