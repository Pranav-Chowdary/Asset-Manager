import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle, Wand2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateApp,
  getListAppsQueryKey,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { TEMPLATES } from "@/lib/templates";
import { safeParseConfig } from "@/lib/config";

export default function BuilderPage() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [name, setName] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [configText, setConfigText] = useState<string>(() =>
    JSON.stringify(TEMPLATES[2].config, null, 2),
  );

  const parseResult = useMemo(() => safeParseConfig(configText), [configText]);

  const createApp = useCreateApp({
    mutation: {
      onSuccess: (created) => {
        toast({ title: `Created "${created.name}"` });
        void qc.invalidateQueries({ queryKey: getListAppsQueryKey() });
        void qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
        setLocation(`/apps/${created.id}`);
      },
      onError: () => {
        toast({ title: t("apiError"), variant: "destructive" });
      },
    },
  });

  function handleTemplate(key: string) {
    const tmpl = TEMPLATES.find((t) => t.key === key);
    if (!tmpl) return;
    setName((current) => current || (tmpl.config.name as string) || "");
    setDescription(
      (current) => current || (tmpl.config.description as string) || "",
    );
    setConfigText(JSON.stringify(tmpl.config, null, 2));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!parseResult.ok) {
      toast({ title: t("configInvalid"), variant: "destructive" });
      return;
    }
    const finalName =
      name.trim() ||
      (parseResult.value.name as string | undefined)?.trim() ||
      "Untitled app";
    const finalDescription =
      description.trim() ||
      (parseResult.value.description as string | undefined) ||
      undefined;

    createApp.mutate({
      data: {
        name: finalName,
        description: finalDescription,
        config: parseResult.value,
      },
    });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {t("builderTitle")}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {t("builderSubtitle")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase text-muted-foreground">
              {t("template")}
            </span>
            {TEMPLATES.map((tmpl) => (
              <Button
                key={tmpl.key}
                variant="outline"
                size="sm"
                onClick={() => handleTemplate(tmpl.key)}
                data-testid={`button-template-${tmpl.key}`}
                className="gap-1.5"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {tmpl.name}
              </Button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">{t("appName")}</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("appNamePlaceholder")}
                data-testid="input-app-name"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="description">{t("appDescription")}</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                data-testid="textarea-app-description"
              />
            </div>
            <Card className={parseResult.ok ? "border-emerald-500/40" : "border-destructive/40"}>
              <CardContent className="flex items-start gap-2 py-3">
                {parseResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-500" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 text-destructive" />
                )}
                <div>
                  <p className="text-sm font-medium">
                    {parseResult.ok ? t("configValid") : t("configInvalid")}
                  </p>
                  {!parseResult.ok ? (
                    <p className="mt-1 break-words text-xs text-destructive">
                      {parseResult.error}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>
            <Button
              type="submit"
              disabled={!parseResult.ok || createApp.isPending}
              data-testid="button-create-app"
            >
              {createApp.isPending ? t("validating") : t("validateBtn")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("builderHelp")}</p>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1.5">
            <Label htmlFor="config">{t("configLabel")}</Label>
            <Textarea
              id="config"
              value={configText}
              onChange={(e) => setConfigText(e.target.value)}
              spellCheck={false}
              className="min-h-[420px] font-mono text-xs leading-relaxed"
              data-testid="textarea-config"
            />
          </div>
        </form>
      </div>
    </AppShell>
  );
}
