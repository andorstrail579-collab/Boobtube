import { Router, type IRouter } from "express";
import healthRouter from "./health";
import postsRouter from "./posts";
import leaderboardRouter from "./leaderboard";
import adminRouter from "./admin";
import uploadRouter from "./upload";
import hallOfFameRouter from "./hallOfFame";

const router: IRouter = Router();

router.use(healthRouter);
router.use(postsRouter);
router.use(leaderboardRouter);
router.use(adminRouter);
router.use(uploadRouter);
router.use(hallOfFameRouter);

export default router;
