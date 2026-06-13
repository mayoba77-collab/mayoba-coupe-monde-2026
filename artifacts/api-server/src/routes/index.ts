import { Router, type IRouter } from "express";
import healthRouter from "./health";
import fixturesRouter from "./fixtures";
import newsRouter from "./news";

const router: IRouter = Router();

router.use(healthRouter);
router.use(fixturesRouter);
router.use(newsRouter);

export default router;
