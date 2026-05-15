import { Router, type IRouter, type Request } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, postsTable, votesTable } from "@workspace/db";
import { CreatePostBody } from "@workspace/api-zod";

const router: IRouter = Router();

function currentWeekOf(): string {
  const now = new Date();
  const jan1 = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(
    ((now.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7,
  );
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    return raw.split(",")[0].trim();
  }
  return req.socket?.remoteAddress ?? req.ip ?? "unknown";
}

router.get("/posts", async (req, res): Promise<void> => {
  const weekOf = typeof req.query.weekOf === "string" ? req.query.weekOf : undefined;
  const category = typeof req.query.category === "string" ? req.query.category : undefined;

  const rows = await db
    .select()
    .from(postsTable)
    .where(
      and(
        weekOf ? eq(postsTable.weekOf, weekOf) : undefined,
        category ? eq(postsTable.category, category) : undefined,
      ),
    )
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

  // Use server-extracted IP as the deduplication key — client token is ignored
  const clientIp = getClientIp(req);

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
      voterToken: clientIp,
    });
  } catch {
    res.status(400).json({ error: "You have already voted on this post" });
    return;
  }

  const [updated] = await db
    .update(postsTable)
    .set({ votes: sql`${postsTable.votes} + 1` })
    .where(eq(postsTable.id, id))
    .returning();

  req.log.info({ postId: id, ip: clientIp }, "Vote recorded");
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
