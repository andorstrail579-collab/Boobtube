import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, postsTable } from "@workspace/db";

const router: IRouter = Router();

function currentWeekOf(): string {
  const now = new Date();
  const jan1 = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(
    ((now.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7,
  );
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

router.get("/leaderboard", async (req, res): Promise<void> => {
  const weekOf =
    typeof req.query.weekOf === "string" ? req.query.weekOf : currentWeekOf();

  const rows = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.weekOf, weekOf))
    .orderBy(desc(postsTable.votes))
    .limit(10);

  const entries = rows.map((post, i) => ({ rank: i + 1, ...post }));

  res.json(entries);
});

export default router;
