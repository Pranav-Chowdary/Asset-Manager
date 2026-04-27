import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

export const notificationsTable = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    appId: text("app_id"),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    read: boolean("read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    byUser: index("notifications_user_idx").on(table.userId, table.read),
  }),
);

export type NotificationRow = typeof notificationsTable.$inferSelect;
export type InsertNotificationRow = typeof notificationsTable.$inferInsert;
