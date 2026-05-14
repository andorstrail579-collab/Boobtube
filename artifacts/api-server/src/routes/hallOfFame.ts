import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, hallOfFameTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/hall-of-fame", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(hallOfFameTable)
    .orderBy(desc(hallOfFameTable.archivedAt));

  res.json(rows);
});

export default router;
