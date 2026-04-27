import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Plus, Database, ArrowRight } from "lucide-react";
import { useListApps } from "@workspace/api-client-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getResources } from "@/lib/config";

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = useListApps();
  const apps = Array.isArray(data) ? data : [];

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {t("dashboardTitle")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("dashboardSubtitle")}
            </p>
          </div>
          <Link href="/builder">
            <Button className="gap-2" data-testid="button-new-app">
              <Plus className="h-4 w-4" />
              {t("newApp")}
            </Button>
          </Link>
        </div>

        <div className="mt-6">
          <h2 className="mb-3 text-sm font-medium uppercase tracking-wider text-muted-foreground">
            {t("yourAppsTitle")}
          </h2>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-28 rounded-lg" />
              <Skeleton className="h-28 rounded-lg" />
              <Skeleton className="h-28 rounded-lg" />
            </div>
          ) : apps.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center gap-4 py-12">
                <Database className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">{t("noApps")}</p>
                <Link href="/builder">
                  <Button className="gap-2" data-testid="button-empty-create">
                    <Plus className="h-4 w-4" />
                    {t("newApp")}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {apps.map((app) => {
                const resources = getResources(app.config);
                return (
                  <Link
                    key={app.id}
                    href={`/apps/${app.id}`}
                    data-testid={`card-app-${app.id}`}
                  >
                    <Card className="cursor-pointer hover-elevate transition-colors h-full">
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-base font-semibold">
                              {app.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {app.slug}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        {app.description ? (
                          <p className="line-clamp-2 text-sm text-muted-foreground">
                            {app.description}
                          </p>
                        ) : null}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {resources.length === 0 ? (
                            <span className="text-xs text-muted-foreground">
                              {t("empty")}
                            </span>
                          ) : (
                            resources.slice(0, 4).map((r) => (
                              <span
                                key={r.name}
                                className="rounded-full border bg-muted/40 px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground"
                              >
                                {r.label ?? r.name}
                              </span>
                            ))
                          )}
                        </div>
                        <p className="mt-3 text-[11px] text-muted-foreground">
                          {t("created")}:{" "}
                          {new Date(app.createdAt).toLocaleDateString(
                            i18n.language,
                          )}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
