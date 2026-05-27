import { Router, type IRouter } from "express";
import healthRouter from "./health";
import analyzeRouter from "./analyze";
import toolsRouter from "./tools";

const router: IRouter = Router();

router.use(healthRouter);
router.use(analyzeRouter);
router.use(toolsRouter);

export default router;
