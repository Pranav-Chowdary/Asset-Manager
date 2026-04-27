import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, appsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../lib/auth";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  const [row] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(appsTable)
    .where(eq(appsTable.ownerId, userId));
  res.json({ userId, appCount: Number(row?.count ?? 0) });
});

export default router;
