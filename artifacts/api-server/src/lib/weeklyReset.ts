import { eq, desc } from "drizzle-orm";
import { db, postsTable, hallOfFameTable } from "@workspace/db";
import { logger } from "./logger";

function previousWeekOf(): string {
  const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const jan1 = new Date(lastWeek.getFullYear(), 0, 1);
  const week = Math.ceil(
    ((lastWeek.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7,
  );
  return `${lastWeek.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

export async function runWeeklyReset(targetWeekOf?: string): Promise<{
  archived: boolean;
  weekOf: string;
  winner: { author: string; votes: number } | null;
  reason?: string;
}> {
  const weekOf = targetWeekOf ?? previousWeekOf();

  // Already archived?
  const [existing] = await db
    .select()
    .from(hallOfFameTable)
    .where(eq(hallOfFameTable.weekOf, weekOf));

  if (existing) {
    logger.info({ weekOf }, "Weekly reset: already archived for this week");
    return { archived: false, weekOf, winner: null, reason: "already_archived" };
  }

  // Find the top-voted post for that week
  const [topPost] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.weekOf, weekOf))
    .orderBy(desc(postsTable.votes))
    .limit(1);

  if (!topPost) {
    logger.info({ weekOf }, "Weekly reset: no posts found for week");
    return { archived: false, weekOf, winner: null, reason: "no_posts" };
  }

  if (topPost.votes === 0) {
    logger.info({ weekOf }, "Weekly reset: top post has zero votes, skipping");
    return { archived: false, weekOf, winner: null, reason: "no_votes" };
  }

  await db.insert(hallOfFameTable).values({
    postId: topPost.id,
    author: topPost.author,
    caption: topPost.caption,
    imageUrl: topPost.imageUrl,
    votes: topPost.votes,
    weekOf,
  });

  logger.info(
    { weekOf, author: topPost.author, votes: topPost.votes },
    "Weekly reset: winner archived to Hall of Fame",
  );

  return {
    archived: true,
    weekOf,
    winner: { author: topPost.author, votes: topPost.votes },
  };
}
