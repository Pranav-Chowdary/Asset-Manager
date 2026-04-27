import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type FieldDef, fieldLabel, fieldOptions } from "@/lib/config";

interface Props {
  fields: FieldDef[];
  initial?: Record<string, unknown> | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel?: () => void;
  submitting?: boolean;
  submitLabel?: string;
}

export function DynamicForm({
  fields,
  initial,
  onSubmit,
  onCancel,
  submitting,
  submitLabel,
}: Props) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Record<string, unknown>>(() => ({
    ...(initial ?? {}),
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setValues({ ...(initial ?? {}) });
    setErrors({});
  }, [initial]);

  function set(name: string, value: unknown) {
    setValues((v) => ({ ...v, [name]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    for (const f of fields) {
      if (f.required) {
        const v = values[f.name];
        if (v === undefined || v === null || v === "") {
          next[f.name] = t("requiredField");
        }
      }
    }
    setErrors(next);
    if (Object.keys(next).length === 0) {
      onSubmit(values);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4"
      data-testid="form-dynamic"
    >
      {fields.map((f) => {
        const id = `field-${f.name}`;
        const label = fieldLabel(f);
        const value = values[f.name];
        const err = errors[f.name];
        const type = (f.type ?? "text").toLowerCase();

        return (
          <div key={f.name} className="flex flex-col gap-1.5">
            <Label htmlFor={id} className="text-sm">
              {label}
              {f.required ? <span className="text-destructive"> *</span> : null}
            </Label>

            {type === "boolean" || type === "bool" ? (
              <div className="flex items-center gap-2">
                <Switch
                  id={id}
                  checked={Boolean(value)}
                  onCheckedChange={(v) => set(f.name, v)}
                  data-testid={`switch-${f.name}`}
                />
              </div>
            ) : type === "select" ? (
              <Select
                value={value == null ? "" : String(value)}
                onValueChange={(v) => set(f.name, v)}
              >
                <SelectTrigger id={id} data-testid={`select-${f.name}`}>
                  <SelectValue placeholder={label} />
                </SelectTrigger>
                <SelectContent>
                  {fieldOptions(f).map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : type === "date" || type === "datetime" ? (
              <Input
                id={id}
                type={type === "datetime" ? "datetime-local" : "date"}
                value={toDateInputValue(value, type)}
                onChange={(e) => set(f.name, e.target.value)}
                data-testid={`input-${f.name}`}
              />
            ) : type === "number" || type === "integer" || type === "float" ? (
              <Input
                id={id}
                type="number"
                value={value == null ? "" : String(value)}
                onChange={(e) =>
                  set(f.name, e.target.value === "" ? "" : Number(e.target.value))
                }
                data-testid={`input-${f.name}`}
              />
            ) : type === "json" ? (
              <Textarea
                id={id}
                rows={4}
                value={
                  typeof value === "string" ? value : value ? JSON.stringify(value, null, 2) : ""
                }
                onChange={(e) => set(f.name, e.target.value)}
                data-testid={`textarea-${f.name}`}
              />
            ) : ((value && typeof value === "string" && value.length > 80) || isLongField(f)) ? (
              <Textarea
                id={id}
                rows={4}
                value={value == null ? "" : String(value)}
                onChange={(e) => set(f.name, e.target.value)}
                data-testid={`textarea-${f.name}`}
              />
            ) : (
              <Input
                id={id}
                type="text"
                value={value == null ? "" : String(value)}
                onChange={(e) => set(f.name, e.target.value)}
                data-testid={`input-${f.name}`}
              />
            )}

            {err ? <p className="text-xs text-destructive">{err}</p> : null}
          </div>
        );
      })}

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            data-testid="button-cancel"
          >
            {t("cancel")}
          </Button>
        ) : null}
        <Button
          type="submit"
          disabled={submitting}
          data-testid="button-submit"
        >
          {submitting ? t("saving") : submitLabel ?? t("saveRecord")}
        </Button>
      </div>
    </form>
  );
}

function toDateInputValue(value: unknown, type: string): string {
  if (!value) return "";
  const s = String(value);
  if (type === "datetime") return s.slice(0, 16);
  return s.slice(0, 10);
}

function isLongField(f: FieldDef): boolean {
  const name = (f.name + " " + (f.label ?? "")).toLowerCase();
  return /(body|notes?|description|content|message)/.test(name);
}
