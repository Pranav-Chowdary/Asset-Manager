import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, appsTable, recordsTable } from "@workspace/db";
import { ImportCsvBody } from "@workspace/api-zod";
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
      type?: string;
    }>;
  }>;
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
    default:
      return typeof value === "string" ? value : String(value);
  }
}

function shapeData(
  resourceDef: ReturnType<typeof getResourceDef>,
  raw: Record<string, unknown>,
): Record<string, unknown> {
  if (!resourceDef || !Array.isArray(resourceDef.fields)) {
    return { ...raw };
  }
  const out: Record<string, unknown> = {};
  const known = new Set<string>();
  for (const f of resourceDef.fields) {
    if (typeof f?.name === "string") {
      known.add(f.name);
      out[f.name] = coerce(raw[f.name], f.type);
    }
  }
  for (const key of Object.keys(raw)) {
    if (!known.has(key)) out[key] = raw[key];
  }
  return out;
}

router.post("/", async (req, res) => {
  const userId = getUserId(req);
  const { appId, resource } = req.params as { appId: string; resource: string };
  const parsed = ImportCsvBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.issues });
    return;
  }
  const [app] = await db
    .select()
    .from(appsTable)
    .where(and(eq(appsTable.id, appId), eq(appsTable.ownerId, userId)));
  if (!app) {
    res.status(404).json({ error: "App not found" });
    return;
  }
  const def = getResourceDef(app.config as AppConfig, resource);
  const mapping = parsed.data.mapping ?? null;
  const errors: Array<{ row: number; message: string }> = [];
  let imported = 0;
  let skipped = 0;

  const inserts: Array<{
    id: string;
    appId: string;
    resource: string;
    ownerId: string;
    data: Record<string, unknown>;
  }> = [];

  parsed.data.rows.forEach((rawRow, idx) => {
    try {
      if (!rawRow || typeof rawRow !== "object") {
        skipped++;
        errors.push({ row: idx, message: "Row is not an object" });
        return;
      }
      const remapped: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(rawRow)) {
        const targetKey = mapping && mapping[k] ? mapping[k] : k;
        if (targetKey) remapped[targetKey] = v;
      }
      const shaped = shapeData(def, remapped);
      inserts.push({
        id: newId("rec"),
        appId,
        resource,
        ownerId: userId,
        data: shaped,
      });
      imported++;
    } catch (err) {
      skipped++;
      errors.push({
        row: idx,
        message: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  if (inserts.length) {
    const CHUNK = 200;
    for (let i = 0; i < inserts.length; i += CHUNK) {
      await db.insert(recordsTable).values(inserts.slice(i, i + CHUNK));
    }
  }

  await notify({
    userId,
    appId,
    kind: "import.completed",
    title: `Imported ${imported} ${resource} ${imported === 1 ? "row" : "rows"}`,
    body: skipped ? `${skipped} skipped` : null,
  });

  res.json({ imported, skipped, errors });
});

export default router;
