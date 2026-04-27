import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { useClerk, useUser } from "@clerk/react";
import { LayoutDashboard, Wrench, LogOut } from "lucide-react";
import { AppLogo } from "@/components/AppLogo";
import { NotificationBell } from "@/components/NotificationBell";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Props {
  children: ReactNode;
}

export function AppShell({ children }: Props) {
  const { t } = useTranslation();
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();

  const initials =
    user?.firstName?.[0] ??
    user?.username?.[0] ??
    user?.primaryEmailAddress?.emailAddress?.[0] ??
    "U";

  const navItems = [
    { href: "/dashboard", label: t("navDashboard"), icon: LayoutDashboard },
    { href: "/builder", label: t("navBuilder"), icon: Wrench },
  ];

  return (
    <div className="flex min-h-[100dvh] bg-background text-foreground">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="px-4 py-5">
          <Link href="/dashboard" data-testid="link-sidebar-home">
            <AppLogo />
          </Link>
        </div>
        <nav className="flex-1 px-2 py-2">
          {navItems.map((item) => {
            const active =
              location === item.href ||
              (item.href === "/dashboard" && location.startsWith("/apps"));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`link-nav-${item.href.replace(/\//g, "")}`}
              >
                <span
                  className={`mb-1 flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "hover-elevate"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <div className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm">
            <Avatar className="h-7 w-7">
              <AvatarImage src={user?.imageUrl} alt="" />
              <AvatarFallback className="text-xs">
                {String(initials).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-xs text-sidebar-foreground/80">
              {user?.primaryEmailAddress?.emailAddress ?? user?.username ?? ""}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            onClick={() => signOut()}
            data-testid="button-sign-out"
          >
            <LogOut className="h-4 w-4" />
            {t("navSignOut")}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/80 px-4 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-3 md:hidden">
            <Link href="/dashboard">
              <AppLogo size={24} />
            </Link>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <LanguageSwitcher />
            <NotificationBell />
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
