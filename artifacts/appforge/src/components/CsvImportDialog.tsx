import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import {
  useImportCsv,
  getListRecordsQueryKey,
  getGetAppSummaryQueryKey,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { parseCsv } from "@/lib/csv";
import {
  type FieldDef,
  type ResourceDef,
  fieldLabel,
} from "@/lib/config";

interface Props {
  appId: string;
  resource: ResourceDef;
}

const IGNORE = "__ignore__";

export function CsvImportDialog({ appId, resource }: Props) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [filename, setFilename] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Array<Record<string, string>>>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const fields: FieldDef[] = useMemo(
    () =>
      Array.isArray(resource.fields)
        ? resource.fields.filter((f): f is FieldDef => !!f && typeof f.name === "string")
        : [],
    [resource],
  );

  const importMutation = useImportCsv({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: t("importDone", { count: data.imported }),
        });
        void qc.invalidateQueries({
          queryKey: getListRecordsQueryKey(appId, resource.name),
        });
        void qc.invalidateQueries({
          queryKey: getGetAppSummaryQueryKey(appId),
        });
        void qc.invalidateQueries({
          queryKey: getListNotificationsQueryKey(),
        });
        resetState();
        setOpen(false);
      },
      onError: () => {
        toast({ title: t("apiError"), variant: "destructive" });
      },
    },
  });

  function resetState() {
    setFilename("");
    setHeaders([]);
    setRows([]);
    setMapping({});
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function autoMap(hs: string[]): Record<string, string> {
    const fieldNames = new Set(fields.map((f) => f.name.toLowerCase()));
    const out: Record<string, string> = {};
    for (const h of hs) {
      const lower = h.toLowerCase();
      const direct = fields.find(
        (f) =>
          f.name.toLowerCase() === lower ||
          (f.label ?? "").toLowerCase() === lower,
      );
      if (direct) out[h] = direct.name;
      else if (fieldNames.has(lower)) out[h] = lower;
      else out[h] = IGNORE;
    }
    return out;
  }

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (parsed.headers.length === 0) {
        setError("Empty CSV file.");
        setHeaders([]);
        setRows([]);
        return;
      }
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setMapping(autoMap(parsed.headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse CSV");
    }
  }

  function runImport() {
    const finalMapping: Record<string, string> = {};
    for (const [src, dst] of Object.entries(mapping)) {
      if (dst && dst !== IGNORE) finalMapping[src] = dst;
    }
    importMutation.mutate({
      appId,
      resource: resource.name,
      data: { rows, mapping: finalMapping },
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetState();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2" data-testid="button-open-csv-import">
          <Upload className="h-4 w-4" />
          {t("importCsv")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("importCsv")}</DialogTitle>
          <DialogDescription>{t("importCsvSubtitle")}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={onFileChange}
              className="hidden"
              data-testid="input-csv-file"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => inputRef.current?.click()}
              data-testid="button-choose-csv"
            >
              {t("uploadFile")}
            </Button>
            {filename ? (
              <span className="truncate text-sm text-muted-foreground">
                {filename} · {rows.length} rows
              </span>
            ) : null}
          </div>

          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}

          {headers.length > 0 ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium">{t("mapHeaders")}</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {headers.map((h) => (
                  <div key={h} className="flex flex-col gap-1.5">
                    <Label className="text-xs text-muted-foreground">{h}</Label>
                    <Select
                      value={mapping[h] ?? IGNORE}
                      onValueChange={(v) =>
                        setMapping((m) => ({ ...m, [h]: v }))
                      }
                    >
                      <SelectTrigger data-testid={`select-map-${h}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={IGNORE}>{t("ignore")}</SelectItem>
                        {fields.map((f) => (
                          <SelectItem key={f.name} value={f.name}>
                            {fieldLabel(f)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              <div className="rounded-md border">
                <p className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">
                  {t("preview")} ({Math.min(rows.length, 5)}/{rows.length})
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/40">
                      <tr>
                        {headers.map((h) => (
                          <th key={h} className="px-2 py-1.5 text-left font-medium">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.slice(0, 5).map((r, i) => (
                        <tr key={i} className="border-t">
                          {headers.map((h) => (
                            <td key={h} className="px-2 py-1.5">
                              {r[h]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" data-testid="button-cancel-import">
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button
            onClick={runImport}
            disabled={!rows.length || importMutation.isPending}
            data-testid="button-run-import"
          >
            {importMutation.isPending ? t("importing") : t("runImport")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
