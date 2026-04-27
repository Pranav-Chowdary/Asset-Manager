import { Link } from "wouter";
import { useTranslation } from "react-i18next";
import { ArrowRight, Database, Bell, Languages, Sparkles, Upload, Code2 } from "lucide-react";
import { AppLogo } from "@/components/AppLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b px-4 py-3 md:px-8">
        <AppLogo />
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link href="/sign-in" data-testid="link-sign-in">
            <Button variant="outline" size="sm">
              {t("ctaSignIn")}
            </Button>
          </Link>
          <Link href="/sign-up" data-testid="link-sign-up">
            <Button size="sm" className="gap-1">
              {t("ctaSignUp")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-5xl flex-col items-center px-4 pb-16 pt-20 text-center md:pt-28">
          <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3 w-3" />
            Config-driven app generator
          </span>
          <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-6xl">
            {t("tagline")}
          </h1>
          <p className="mt-5 max-w-2xl text-balance text-lg text-muted-foreground">
            {t("heroLead")}
          </p>
          <div className="mt-8 flex items-center gap-3">
            <Link href="/sign-up">
              <Button size="lg" className="gap-2" data-testid="button-hero-cta">
                {t("ctaSignUp")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline">
                {t("ctaSignIn")}
              </Button>
            </Link>
          </div>

          <div className="mt-14 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
            <FeaturePill icon={Database} label={t("featureCSV")} body={t("featureCSVBody")} />
            <FeaturePill icon={Bell} label={t("featureNotif")} body={t("featureNotifBody")} />
            <FeaturePill icon={Languages} label={t("featureI18n")} body={t("featureI18nBody")} />
          </div>
        </section>

        <section className="border-t bg-muted/20">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 py-16 md:grid-cols-2">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-primary">
                How it works
              </span>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
                Describe it. Ship it.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Define your data model in JSON. AppForge instantly creates the
                CRUD APIs, the dashboard, the forms, the tables — even bulk CSV
                imports and notifications.
              </p>
              <ul className="mt-5 space-y-3 text-sm">
                <li className="flex items-start gap-2">
                  <Code2 className="mt-0.5 h-4 w-4 text-primary" />
                  Resources, fields and screens from a single config file.
                </li>
                <li className="flex items-start gap-2">
                  <Upload className="mt-0.5 h-4 w-4 text-primary" />
                  Import existing data from CSV in seconds.
                </li>
                <li className="flex items-start gap-2">
                  <Bell className="mt-0.5 h-4 w-4 text-primary" />
                  Built-in in-app notifications for every meaningful event.
                </li>
              </ul>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-sm">
              <pre className="overflow-x-auto rounded-lg bg-muted/60 p-4 text-xs leading-relaxed">
                <code>{EXAMPLE_CONFIG}</code>
              </pre>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t px-4 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} AppForge ·{" "}
        <a href={basePath || "/"} className="hover:underline">
          {t("brand")}
        </a>
      </footer>
    </div>
  );
}

function FeaturePill({
  icon: Icon,
  label,
  body,
}: {
  icon: typeof Database;
  label: string;
  body: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4 text-left shadow-sm">
      <Icon className="mb-2 h-4 w-4 text-primary" />
      <p className="text-sm font-medium">{label}</p>
      <p className="mt-1 text-xs text-muted-foreground">{body}</p>
    </div>
  );
}

const EXAMPLE_CONFIG = `{
  "name": "Task Tracker",
  "resources": [
    {
      "name": "tasks",
      "label": "Tasks",
      "fields": [
        { "name": "title", "type": "text", "required": true },
        { "name": "done", "type": "boolean" },
        {
          "name": "priority",
          "type": "select",
          "options": ["low", "medium", "high"]
        },
        { "name": "dueDate", "type": "date" }
      ]
    }
  ]
}`;
