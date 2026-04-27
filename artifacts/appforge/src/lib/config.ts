export interface FieldDef {
  name: string;
  label?: string;
  type?:
    | "text"
    | "number"
    | "boolean"
    | "date"
    | "datetime"
    | "select"
    | "json";
  required?: boolean;
  options?: Array<string | { label?: string; value?: string }>;
}

export interface ResourceDef {
  name: string;
  label?: string;
  fields?: FieldDef[];
}

export interface AppConfig {
  name?: string;
  description?: string;
  resources?: ResourceDef[];
  [key: string]: unknown;
}

export function safeParseConfig(text: string):
  | { ok: true; value: AppConfig }
  | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false, error: "Top-level config must be a JSON object." };
    }
    return { ok: true, value: parsed as AppConfig };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function getResources(config: unknown): ResourceDef[] {
  if (!config || typeof config !== "object") return [];
  const arr = (config as AppConfig).resources;
  if (!Array.isArray(arr)) return [];
  return arr.filter(
    (r): r is ResourceDef => !!r && typeof r === "object" && typeof r.name === "string",
  );
}

export function getFields(resource: ResourceDef | null | undefined): FieldDef[] {
  if (!resource || !Array.isArray(resource.fields)) return [];
  return resource.fields.filter(
    (f): f is FieldDef => !!f && typeof f === "object" && typeof f.name === "string",
  );
}

export function fieldOptions(field: FieldDef): Array<{ label: string; value: string }> {
  if (!Array.isArray(field.options)) return [];
  return field.options.map((opt) => {
    if (typeof opt === "string") return { label: opt, value: opt };
    return {
      label: opt.label ?? opt.value ?? "",
      value: opt.value ?? opt.label ?? "",
    };
  });
}

export function fieldLabel(field: FieldDef): string {
  return field.label ?? field.name;
}

export function resourceLabel(resource: ResourceDef): string {
  return resource.label ?? resource.name;
}

export function previewValue(
  fields: FieldDef[],
  data: Record<string, unknown>,
): string {
  for (const f of fields) {
    const v = data[f.name];
    if (typeof v === "string" && v.trim()) return v;
    if (typeof v === "number") return String(v);
  }
  for (const v of Object.values(data)) {
    if (typeof v === "string" && v.trim()) return v;
  }
  return "—";
}
