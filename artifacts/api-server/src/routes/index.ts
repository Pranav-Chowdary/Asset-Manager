import { Router, type IRouter } from "express";
import healthRouter from "./health";
import appsRouter from "./apps";
import recordsRouter from "./records";
import importRouter from "./import";
import notificationsRouter from "./notifications";
import meRouter from "./me";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/apps", appsRouter);
router.use("/apps/:appId/resources/:resource/records", recordsRouter);
router.use("/apps/:appId/resources/:resource/import", importRouter);
router.use("/notifications", notificationsRouter);
router.use("/me", meRouter);

export default router;
