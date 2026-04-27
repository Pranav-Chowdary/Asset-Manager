import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListNotifications,
  useMarkAllNotificationsRead,
  getListNotificationsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export function NotificationBell() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useListNotifications({
    query: {
      queryKey: getListNotificationsQueryKey(),
      refetchInterval: 15_000,
    },
  });
  const markAll = useMarkAllNotificationsRead({
    mutation: {
      onSuccess: () => {
        void qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      },
    },
  });

  const items = Array.isArray(data) ? data : [];
  const unread = items.filter((n) => !n.read).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="relative"
          data-testid="button-notifications"
          aria-label={t("notifications")}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 ? (
            <Badge
              variant="destructive"
              className="absolute -top-1.5 -right-1.5 h-5 min-w-[1.25rem] px-1 text-[10px] font-semibold tabular-nums"
              data-testid="badge-notif-count"
            >
              {unread > 99 ? "99+" : unread}
            </Badge>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-medium">{t("notifications")}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAll.mutate()}
            disabled={!unread || markAll.isPending}
            data-testid="button-mark-all-read"
          >
            {t("markAllRead")}
          </Button>
        </div>
        <ScrollArea className="max-h-80">
          {isLoading ? (
            <p className="px-3 py-6 text-sm text-muted-foreground">
              {t("loading")}
            </p>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-sm text-muted-foreground">
              {t("noNotifications")}
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((n) => (
                <li
                  key={n.id}
                  className={`px-3 py-2 ${n.read ? "opacity-70" : "bg-accent/40"}`}
                  data-testid={`notif-${n.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{n.title}</p>
                    {!n.read ? (
                      <span
                        className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary"
                        aria-label="unread"
                      />
                    ) : null}
                  </div>
                  {n.body ? (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {n.body}
                    </p>
                  ) : null}
                  <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {new Date(n.createdAt).toLocaleString(i18n.language)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
