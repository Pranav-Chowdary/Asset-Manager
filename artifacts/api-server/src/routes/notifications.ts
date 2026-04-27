import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../lib/auth";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  const rows = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, userId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(100);
  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      appId: r.appId ?? null,
      kind: r.kind,
      title: r.title,
      body: r.body ?? null,
      read: r.read,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post("/read-all", async (req, res) => {
  const userId = getUserId(req);
  const result = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(
      and(eq(notificationsTable.userId, userId), eq(notificationsTable.read, false)),
    )
    .returning({ id: notificationsTable.id });
  res.json({ updated: result.length });
});

export default router;
