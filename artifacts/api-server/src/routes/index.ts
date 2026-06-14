import { Router, type IRouter } from "express";
import healthRouter from "./health";
import patientsRouter from "./patients";
import statsRouter from "./stats";
import zonesRouter from "./zones";

const router: IRouter = Router();

router.use(healthRouter);
router.use(patientsRouter);
router.use(statsRouter);
router.use(zonesRouter);

export default router;
