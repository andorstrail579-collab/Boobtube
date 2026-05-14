import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, postsTable } from "@workspace/db";
import { logger } from "../lib/logger";
import { runWeeklyReset } from "../lib/weeklyReset";

const router: IRouter = Router();

function requireAdminKey(req: Request, res: Response, next: NextFunction): void {
  const adminSecret = process.env.ADMIN_SECRET;
  if (!adminSecret) {
    logger.error("ADMIN_SECRET env var is not set");
    res.status(500).json({ error: "Admin not configured" });
    return;
  }
  const provided = req.headers["x-admin-key"];
  if (!provided || provided !== adminSecret) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.get("/admin/flagged", requireAdminKey, async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.flagged, true))
    .orderBy(postsTable.createdAt);

  req.log.info({ count: rows.length }, "Admin: listed flagged posts");
  res.json(rows);
});

router.post("/admin/posts/:id/approve", requireAdminKey, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid post id" });
    return;
  }

  const [updated] = await db
    .update(postsTable)
    .set({ flagged: false })
    .where(eq(postsTable.id, id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  req.log.info({ postId: id }, "Admin: post approved (unflagged)");
  res.json(updated);
});

router.delete("/admin/posts/:id", requireAdminKey, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid post id" });
    return;
  }

  const [deleted] = await db
    .delete(postsTable)
    .where(eq(postsTable.id, id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Post not found" });
    return;
  }

  req.log.info({ postId: id }, "Admin: post permanently deleted");
  res.sendStatus(204);
});

router.post("/admin/weekly-reset", requireAdminKey, async (req, res): Promise<void> => {
  const weekOf = typeof req.body?.weekOf === "string" ? req.body.weekOf : undefined;
  const result = await runWeeklyReset(weekOf);
  req.log.info(result, "Admin: weekly reset triggered manually");
  res.json(result);
});

export default router;
