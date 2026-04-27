import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Database,
  Plus,
  Pencil,
  Trash2,
  Search,
  AlertCircle,
} from "lucide-react";
import {
  useGetApp,
  useGetAppSummary,
  useListRecords,
  useCreateRecord,
  useUpdateRecord,
  useDeleteRecord,
  useDeleteApp,
  getListRecordsQueryKey,
  getGetAppSummaryQueryKey,
  getListAppsQueryKey,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import type { RecordModel } from "@workspace/api-zod";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { DynamicForm } from "@/components/DynamicForm";
import { CsvImportDialog } from "@/components/CsvImportDialog";
import {
  fieldLabel,
  getFields,
  getResources,
  previewValue,
  resourceLabel,
  type ResourceDef,
} from "@/lib/config";

export default function AppDetailPage() {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const params = useParams<{ appId: string; resource?: string }>();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const appId = params.appId;

  const { data: app, isLoading: appLoading, error: appError } = useGetApp(appId);
  const { data: summary } = useGetAppSummary(appId, {
    query: {
      queryKey: getGetAppSummaryQueryKey(appId),
      refetchInterval: 30_000,
    },
  });

  const resources: ResourceDef[] = useMemo(
    () => (app ? getResources(app.config) : []),
    [app],
  );

  const activeResource: ResourceDef | null = useMemo(() => {
    if (resources.length === 0) return null;
    if (params.resource) {
      const found = resources.find((r) => r.name === params.resource);
      if (found) return found;
    }
    return resources[0];
  }, [resources, params.resource]);

  const fields = useMemo(() => getFields(activeResource), [activeResource]);

  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<RecordModel | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setSearch("");
    setCreating(false);
    setEditing(null);
  }, [activeResource?.name, appId]);

  const { data: records, isLoading: recordsLoading } = useListRecords(
    appId,
    activeResource?.name ?? "",
    { q: search || undefined },
    {
      query: {
        queryKey: getListRecordsQueryKey(appId, activeResource?.name ?? "", {
          q: search || undefined,
        }),
        enabled: !!activeResource,
      },
    },
  );

  function invalidateAll() {
    if (!activeResource) return;
    void qc.invalidateQueries({
      queryKey: getListRecordsQueryKey(appId, activeResource.name),
    });
    void qc.invalidateQueries({ queryKey: getGetAppSummaryQueryKey(appId) });
    void qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
  }

  const createRecord = useCreateRecord({
    mutation: {
      onSuccess: () => {
        invalidateAll();
        setCreating(false);
      },
      onError: () => toast({ title: t("apiError"), variant: "destructive" }),
    },
  });

  const updateRecord = useUpdateRecord({
    mutation: {
      onSuccess: () => {
        invalidateAll();
        setEditing(null);
      },
      onError: () => toast({ title: t("apiError"), variant: "destructive" }),
    },
  });

  const deleteRecord = useDeleteRecord({
    mutation: {
      onSuccess: () => invalidateAll(),
      onError: () => toast({ title: t("apiError"), variant: "destructive" }),
    },
  });

  const deleteApp = useDeleteApp({
    mutation: {
      onSuccess: () => {
        toast({ title: `Deleted "${app?.name ?? ""}"` });
        void qc.invalidateQueries({ queryKey: getListAppsQueryKey() });
        setLocation("/dashboard");
      },
      onError: () => toast({ title: t("apiError"), variant: "destructive" }),
    },
  });

  if (appLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="mt-4 h-72 w-full" />
        </div>
      </AppShell>
    );
  }

  if (appError || !app) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl px-4 py-12 md:px-8">
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <AlertCircle className="h-6 w-6 text-destructive" />
              <p className="text-sm">App not found.</p>
              <Link href="/dashboard">
                <Button variant="outline" size="sm">
                  {t("backToApps")}
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    );
  }

  const recordList = Array.isArray(records) ? records : [];

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <Link href="/dashboard">
          <Button
            variant="ghost"
            size="sm"
            className="mb-3 gap-1.5"
            data-testid="button-back"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("backToApps")}
          </Button>
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight md:text-3xl">
              {app.name}
            </h1>
            {app.description ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {app.description}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2 text-destructive hover:text-destructive"
                  data-testid="button-delete-app"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("deleteApp")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t("deleteApp")}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t("confirmDeleteApp")}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel data-testid="button-cancel-delete-app">
                    {t("cancel")}
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => deleteApp.mutate({ appId })}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    data-testid="button-confirm-delete-app"
                  >
                    {t("delete")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
          <Card>
            <CardContent className="py-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {t("totalRecords")}
              </p>
              <p
                className="mt-1 text-3xl font-semibold tabular-nums"
                data-testid="text-total-records"
              >
                {summary?.totalRecords ?? 0}
              </p>
            </CardContent>
          </Card>
          <Card className="md:col-span-2">
            <CardContent className="py-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {t("resourcesHeading")}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(summary?.resources ?? []).length === 0 ? (
                  <span className="text-sm text-muted-foreground">
                    {t("empty")}
                  </span>
                ) : (
                  (summary?.resources ?? []).map((r) => (
                    <span
                      key={r.resource}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-0.5 text-xs"
                    >
                      <Database className="h-3 w-3" />
                      {r.resource}
                      <span className="font-medium tabular-nums">{r.count}</span>
                    </span>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[200px_1fr]">
          <aside className="flex flex-col gap-1">
            <p className="px-2 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {t("resourcesHeading")}
            </p>
            {resources.length === 0 ? (
              <p className="rounded-md border border-dashed px-3 py-4 text-xs text-muted-foreground">
                No resources defined in this config.
              </p>
            ) : (
              resources.map((r) => {
                const active = activeResource?.name === r.name;
                return (
                  <Link
                    key={r.name}
                    href={`/apps/${appId}/${r.name}`}
                    data-testid={`link-resource-${r.name}`}
                  >
                    <span
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                        active ? "bg-accent text-accent-foreground" : "hover-elevate"
                      }`}
                    >
                      <span className="truncate">{resourceLabel(r)}</span>
                    </span>
                  </Link>
                );
              })
            )}
          </aside>

          <section className="min-w-0">
            {!activeResource ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-muted-foreground">
                  No resources to display.
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {resourceLabel(activeResource)}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {fields.length} {fields.length === 1 ? "field" : "fields"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="search"
                        placeholder={t("search")}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-8 w-48 pl-7 text-xs"
                        data-testid="input-search"
                      />
                    </div>
                    <CsvImportDialog appId={appId} resource={activeResource} />
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => setCreating(true)}
                      data-testid="button-add-record"
                    >
                      <Plus className="h-4 w-4" />
                      {t("addRecord")}
                    </Button>
                  </div>
                </div>

                <Card className="mt-4 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          {fields.length === 0 ? (
                            <th className="px-3 py-2 text-left">Data</th>
                          ) : (
                            fields.map((f) => (
                              <th key={f.name} className="px-3 py-2 text-left">
                                {fieldLabel(f)}
                              </th>
                            ))
                          )}
                          <th className="w-20 px-3 py-2 text-right" />
                        </tr>
                      </thead>
                      <tbody>
                        {recordsLoading ? (
                          <tr>
                            <td
                              colSpan={Math.max(fields.length, 1) + 1}
                              className="px-3 py-8 text-center text-xs text-muted-foreground"
                            >
                              {t("loading")}
                            </td>
                          </tr>
                        ) : recordList.length === 0 ? (
                          <tr>
                            <td
                              colSpan={Math.max(fields.length, 1) + 1}
                              className="px-3 py-10 text-center text-sm text-muted-foreground"
                            >
                              {t("noRecords")}
                            </td>
                          </tr>
                        ) : (
                          recordList.map((rec) => {
                            const data = (rec.data ?? {}) as Record<string, unknown>;
                            return (
                              <tr
                                key={rec.id}
                                className="border-t hover:bg-muted/30"
                                data-testid={`row-record-${rec.id}`}
                              >
                                {fields.length === 0 ? (
                                  <td className="px-3 py-2 align-top">
                                    <code className="text-xs">
                                      {previewValue([], data)}
                                    </code>
                                  </td>
                                ) : (
                                  fields.map((f) => (
                                    <td key={f.name} className="px-3 py-2 align-top">
                                      <CellValue value={data[f.name]} type={f.type} locale={i18n.language} />
                                    </td>
                                  ))
                                )}
                                <td className="px-3 py-2 text-right align-top">
                                  <div className="flex justify-end gap-1">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7"
                                      onClick={() => setEditing(rec)}
                                      data-testid={`button-edit-${rec.id}`}
                                      aria-label={t("editRecord")}
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-destructive hover:text-destructive"
                                      onClick={() =>
                                        deleteRecord.mutate({
                                          appId,
                                          resource: activeResource.name,
                                          recordId: rec.id,
                                        })
                                      }
                                      data-testid={`button-delete-${rec.id}`}
                                      aria-label={t("deleteRecord")}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </section>
        </div>

        {activeResource ? (
          <>
            <Dialog open={creating} onOpenChange={setCreating}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{t("addRecord")}</DialogTitle>
                  <DialogDescription>
                    {resourceLabel(activeResource)}
                  </DialogDescription>
                </DialogHeader>
                <DynamicForm
                  fields={fields}
                  onSubmit={(data) =>
                    createRecord.mutate({
                      appId,
                      resource: activeResource.name,
                      data: { data },
                    })
                  }
                  onCancel={() => setCreating(false)}
                  submitting={createRecord.isPending}
                  submitLabel={t("addRecord")}
                />
              </DialogContent>
            </Dialog>

            <Dialog
              open={!!editing}
              onOpenChange={(v) => {
                if (!v) setEditing(null);
              }}
            >
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{t("editRecord")}</DialogTitle>
                  <DialogDescription>
                    {resourceLabel(activeResource)}
                  </DialogDescription>
                </DialogHeader>
                {editing ? (
                  <DynamicForm
                    fields={fields}
                    initial={(editing.data ?? {}) as Record<string, unknown>}
                    onSubmit={(data) =>
                      updateRecord.mutate({
                        appId,
                        resource: activeResource.name,
                        recordId: editing.id,
                        data: { data },
                      })
                    }
                    onCancel={() => setEditing(null)}
                    submitting={updateRecord.isPending}
                    submitLabel={t("saveRecord")}
                  />
                ) : null}
              </DialogContent>
            </Dialog>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}

function CellValue({
  value,
  type,
  locale,
}: {
  value: unknown;
  type?: string;
  locale: string;
}) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  const t = (type || "text").toLowerCase();
  if (t === "boolean" || t === "bool") {
    return value ? "✓" : "—";
  }
  if (t === "date") {
    try {
      return <>{new Date(String(value)).toLocaleDateString(locale)}</>;
    } catch {
      return <>{String(value)}</>;
    }
  }
  if (t === "datetime") {
    try {
      return <>{new Date(String(value)).toLocaleString(locale)}</>;
    } catch {
      return <>{String(value)}</>;
    }
  }
  if (typeof value === "object") {
    return (
      <code className="text-xs text-muted-foreground">
        {JSON.stringify(value)}
      </code>
    );
  }
  const s = String(value);
  return <span className="line-clamp-2 break-words">{s}</span>;
}
