import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db,
  appsTable,
  recordsTable,
  notificationsTable,
} from "@workspace/db";
import {
  CreateAppBody,
  UpdateAppBody,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../lib/auth";
import { newId, slugify } from "../lib/ids";
import { notify } from "../lib/notify";

const router: IRouter = Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  const rows = await db
    .select()
    .from(appsTable)
    .where(eq(appsTable.ownerId, userId))
    .orderBy(desc(appsTable.updatedAt));

  res.json(
    rows.map((r) => ({
      id: r.id,
      ownerId: r.ownerId,
      name: r.name,
      slug: r.slug,
      description: r.description ?? null,
      config: r.config ?? {},
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  );
});

router.post("/", async (req, res) => {
  const userId = getUserId(req);
  const parsed = CreateAppBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const body = parsed.data;
  const baseSlug = body.slug ? slugify(body.slug) : slugify(body.name);
  let slug = baseSlug;

  // De-duplicate slug per user
  const existing = await db
    .select({ slug: appsTable.slug })
    .from(appsTable)
    .where(eq(appsTable.ownerId, userId));
  const taken = new Set(existing.map((r) => r.slug));
  let i = 2;
  while (taken.has(slug)) slug = `${baseSlug}-${i++}`;

  const id = newId("app");
  await db.insert(appsTable).values({
    id,
    ownerId: userId,
    name: body.name,
    slug,
    description: body.description ?? null,
    config: body.config ?? {},
  });

  const [row] = await db
    .select()
    .from(appsTable)
    .where(eq(appsTable.id, id));
  if (!row) {
    res.status(500).json({ error: "Failed to create app" });
    return;
  }

  await notify({
    userId,
    appId: id,
    kind: "app.created",
    title: `Created app "${row.name}"`,
    body: `Slug: ${row.slug}`,
  });

  res.status(201).json({
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    config: row.config ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.get("/:appId", async (req, res) => {
  const userId = getUserId(req);
  const { appId } = req.params;
  const [row] = await db
    .select()
    .from(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  if (!row) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  res.json({
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    config: row.config ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.put("/:appId", async (req, res) => {
  const userId = getUserId(req);
  const { appId } = req.params;
  const parsed = UpdateAppBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const body = parsed.data;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (body.name != null) updates.name = body.name;
  if (body.description !== undefined) updates.description = body.description;
  if (body.config != null) updates.config = body.config;

  await db
    .update(appsTable)
    .set(updates)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));

  const [row] = await db
    .select()
    .from(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  if (!row) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  await notify({
    userId,
    appId,
    kind: "app.updated",
    title: `Updated app "${row.name}"`,
  });
  res.json({
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    config: row.config ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.delete("/:appId", async (req, res) => {
  const userId = getUserId(req);
  const { appId } = req.params;
  await db
    .delete(recordsTable)
    .where(and(eq(recordsTable.appId, appId), eq(recordsTable.ownerId, userId)));
  await db
    .delete(notificationsTable)
    .where(
      and(eq(notificationsTable.appId, appId), eq(notificationsTable.userId, userId)),
    );
  await db
    .delete(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  res.status(204).end();
});

router.get("/:appId/summary", async (req, res) => {
  const userId = getUserId(req);
  const { appId } = req.params;
  const [app] = await db
    .select()
    .from(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  const counts = await db
    .select({
      resource: recordsTable.resource,
      count: sql<number>`cast(count(*) as int)`,
    })
    .from(recordsTable)
    .where(and(eq(recordsTable.appId, appId), eq(recordsTable.ownerId, userId)))
    .groupBy(recordsTable.resource);

  const recent = await db
    .select()
    .from(recordsTable)
    .where(and(eq(recordsTable.appId, appId), eq(recordsTable.ownerId, userId)))
    .orderBy(desc(recordsTable.updatedAt))
    .limit(8);

  const total = counts.reduce((s, r) => s + Number(r.count || 0), 0);

  res.json({
    appId,
    totalRecords: total,
    resources: counts.map((c) => ({
      resource: c.resource,
      count: Number(c.count || 0),
    })),
    recentRecords: recent.map((r) => ({
      id: r.id,
      appId: r.appId,
      resource: r.resource,
      ownerId: r.ownerId,
      data: r.data ?? {},
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  });
});

export default router;
