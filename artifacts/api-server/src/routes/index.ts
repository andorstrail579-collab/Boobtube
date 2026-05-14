import { Router, type IRouter } from "express";
import healthRouter from "./health";
import postsRouter from "./posts";
import leaderboardRouter from "./leaderboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(postsRouter);
router.use(leaderboardRouter);

export default router;
