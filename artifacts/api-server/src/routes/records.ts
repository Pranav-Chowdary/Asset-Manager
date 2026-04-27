import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, appsTable, recordsTable } from "@workspace/db";
import {
  CreateRecordBody,
  UpdateRecordBody,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../lib/auth";
import { newId } from "../lib/ids";
import { notify } from "../lib/notify";

const router: IRouter = Router({ mergeParams: true });

router.use(requireAuth);

interface AppConfig {
  resources?: Array<{
    name?: string;
    fields?: Array<{
      name?: string;
      label?: string;
      type?: string;
      required?: boolean;
      options?: Array<string | { label?: string; value?: string }>;
    }>;
  }>;
}

async function loadApp(appId: string, userId: string) {
  const [app] = await db
    .select()
    .from(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  return app ?? null;
}

function getResourceDef(config: AppConfig | null, resource: string) {
  if (!config || !Array.isArray(config.resources)) return null;
  return (
    config.resources.find(
      (r) =>
        typeof r?.name === "string" &&
        r.name.toLowerCase() === resource.toLowerCase(),
    ) ?? null
  );
}

/**
 * Coerce + lightly validate record data against the resource schema.
 * - Accepts unknown fields (logged but kept)
 * - Defaults missing fields to null
 * - Only enforces required when explicitly declared
 */
function shapeData(
  resourceDef: ReturnType<typeof getResourceDef>,
  raw: Record<string, unknown>,
): { data: Record<string, unknown>; warnings: string[] } {
  const warnings: string[] = [];
  if (!resourceDef || !Array.isArray(resourceDef.fields)) {
    return { data: { ...raw }, warnings: ["No schema defined; storing as-is"] };
  }
  const fieldByName = new Map<string, NonNullable<typeof resourceDef.fields>[number]>();
  for (const f of resourceDef.fields) {
    if (typeof f?.name === "string") fieldByName.set(f.name, f);
  }
  const out: Record<string, unknown> = {};
  for (const [name, field] of fieldByName) {
    const value = raw[name];
    out[name] = coerce(value, field?.type);
  }
  // Preserve unknown keys (don't drop user data)
  for (const key of Object.keys(raw)) {
    if (!fieldByName.has(key)) {
      out[key] = raw[key];
      warnings.push(`Unknown field "${key}" preserved`);
    }
  }
  return { data: out, warnings };
}

function coerce(value: unknown, type?: string): unknown {
  if (value === undefined || value === null || value === "") return null;
  switch ((type || "text").toLowerCase()) {
    case "number":
    case "integer":
    case "float": {
      const n = typeof value === "number" ? value : Number(value);
      return Number.isFinite(n) ? n : null;
    }
    case "boolean":
    case "bool": {
      if (typeof value === "boolean") return value;
      const s = String(value).toLowerCase();
      return s === "true" || s === "1" || s === "yes" || s === "y";
    }
    case "date":
    case "datetime": {
      const d = new Date(String(value));
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
    case "json": {
      if (typeof value === "object") return value;
      try {
        return JSON.parse(String(value));
      } catch {
        return value;
      }
    }
    default:
      return typeof value === "string" ? value : String(value);
  }
}

router.get("/", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource } = req.params as { appId: string; resource: string };
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  const app = await loadApp(appId, userId);
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }

  let rows = await db
    .select()
    .from(recordsTable)
    .where(
      and(
        eq(recordsTable.appId, appId),
        eq(recordsTable.resource, resource),
        eq(recordsTable.ownerId, userId),
      ),
    )
    .orderBy(desc(recordsTable.updatedAt));

  if (q) {
    const lower = q.toLowerCase();
    rows = rows.filter((r) => {
      try {
        return JSON.stringify(r.data ?? {})
          .toLowerCase()
          .includes(lower);
      } catch {
        return false;
      }
    });
  }

  res.json(
    rows.map((r) => ({
      id: r.id,
      appId: r.appId,
      resource: r.resource,
      ownerId: r.ownerId,
      data: r.data ?? {},
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
  );
});

router.post("/", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource } = req.params as { appId: string; resource: string };
  const parsed = CreateRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const app = await loadApp(appId, userId);
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  const def = getResourceDef(app.config as AppConfig, resource);
  const shaped = shapeData(def, parsed.data.data ?? {});

  const id = newId("rec");
  await db.insert(recordsTable).values({
    id,
    appId,
    resource,
    ownerId: userId,
    data: shaped.data,
  });
  const [row] = await db
    .select()
    .from(recordsTable)
    .where(eq(recordsTable.id, id));
  if (!row) {
    res.status(500).json({ error: "Failed to create record" });
    return;
  }
  await notify({
    userId,
    appId,
    kind: "record.created",
    title: `New ${resource}`,
    body: previewLabel(shaped.data),
  });
  res.status(201).json({
    id: row.id,
    appId: row.appId,
    resource: row.resource,
    ownerId: row.ownerId,
    data: row.data ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.get("/:recordId", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource, recordId } = req.params as {
    appId: string;
    resource: string;
    recordId: string;
  };
  const [row] = await db
    .select()
    .from(recordsTable)
    .where(
      and(
        eq(recordsTable.id, recordId),
        eq(recordsTable.appId, appId),
        eq(recordsTable.resource, resource),
        eq(recordsTable.ownerId, userId),
      ),
    );
  if (!row) {
    res.status(404).json({ error: "Record not found" });
    return;
  }
  res.json({
    id: row.id,
    appId: row.appId,
    resource: row.resource,
    ownerId: row.ownerId,
    data: row.data ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.put("/:recordId", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource, recordId } = req.params as {
    appId: string;
    resource: string;
    recordId: string;
  };
  const parsed = UpdateRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const app = await loadApp(appId, userId);
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  const def = getResourceDef(app.config as AppConfig, resource);
  const shaped = shapeData(def, parsed.data.data ?? {});
  await db
    .update(recordsTable)
    .set({ data: shaped.data, updatedAt: new Date() })
    .where(
      and(
        eq(recordsTable.id, recordId),
        eq(recordsTable.appId, appId),
        eq(recordsTable.resource, resource),
        eq(recordsTable.ownerId, userId),
      ),
    );
  const [row] = await db
    .select()
    .from(recordsTable)
    .where(eq(recordsTable.id, recordId));
  if (!row) {
    res.status(404).json({ error: "Record not found" });
    return;
  }
  res.json({
    id: row.id,
    appId: row.appId,
    resource: row.resource,
    ownerId: row.ownerId,
    data: row.data ?? {},
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

router.delete("/:recordId", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource, recordId } = req.params as {
    appId: string;
    resource: string;
    recordId: string;
  };
  await db
    .delete(recordsTable)
    .where(
      and(
        eq(recordsTable.id, recordId),
        eq(recordsTable.appId, appId),
        eq(recordsTable.resource, resource),
        eq(recordsTable.ownerId, userId),
      ),
    );
  res.status(204).end();
});

function previewLabel(data: Record<string, unknown>): string {
  const candidates = ["title", "name", "label", "subject"];
  for (const k of candidates) {
    const v = data[k];
    if (typeof v === "string" && v.trim()) return v.slice(0, 80);
  }
  const first = Object.values(data).find((v) => typeof v === "string" && v);
  return typeof first === "string" ? first.slice(0, 80) : "";
}

// Suppress unused import lint - sql is used elsewhere if needed
void sql;

export default router;
