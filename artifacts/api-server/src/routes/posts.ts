import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, postsTable, votesTable } from "@workspace/db";
import { CreatePostBody, VotePostBody } from "@workspace/api-zod";

const router: IRouter = Router();

function currentWeekOf(): string {
  const now = new Date();
  const jan1 = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(
    ((now.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7,
  );
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

router.get("/posts", async (req, res): Promise<void> => {
  const weekOf = typeof req.query.weekOf === "string" ? req.query.weekOf : undefined;

  const rows = await db
    .select()
    .from(postsTable)
    .where(weekOf ? eq(postsTable.weekOf, weekOf) : undefined)
    .orderBy(sql`${postsTable.votes} DESC, ${postsTable.createdAt} DESC`);

  res.json(rows);
});

router.post("/posts", async (req, res): Promise<void> => {
  const parsed = CreatePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const weekOf = parsed.data.weekOf ?? currentWeekOf();

  const [post] = await db
    .insert(postsTable)
    .values({ ...parsed.data, weekOf })
    .returning();

  res.status(201).json(post);
});

router.post("/posts/:id/vote", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid post id" });
    return;
  }

  const parsed = VotePostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, id));

  if (!existing) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  try {
    await db.insert(votesTable).values({
      postId: id,
      voterToken: parsed.data.voterToken,
    });
  } catch {
    res.status(400).json({ error: "Already voted on this post" });
    return;
  }

  const [updated] = await db
    .update(postsTable)
    .set({ votes: sql`${postsTable.votes} + 1` })
    .where(eq(postsTable.id, id))
    .returning();

  req.log.info({ postId: id }, "Vote recorded");
  res.json(updated);
});

router.post("/posts/:id/report", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid post id" });
    return;
  }

  const [updated] = await db
    .update(postsTable)
    .set({ flagged: true })
    .where(eq(postsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  req.log.info({ postId: id }, "Post flagged for moderation");
  res.json(updated);
});

export default router;
