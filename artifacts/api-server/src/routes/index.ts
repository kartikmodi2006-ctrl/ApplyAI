import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analyzeRouter from "./analyze";
import toolsRouter from "./tools";
import resumeRouter from "./resume";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analyzeRouter);
router.use(toolsRouter);
router.use(resumeRouter);

export default router;
