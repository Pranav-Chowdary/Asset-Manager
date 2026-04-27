import { pgTable, text, timestamp, jsonb, index } from "drizzle-orm/pg-core";

export const recordsTable = pgTable(
  "records",
  {
    id: text("id").primaryKey(),
    appId: text("app_id").notNull(),
    resource: text("resource").notNull(),
    ownerId: text("owner_id").notNull(),
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    byAppResource: index("records_app_resource_idx").on(
      table.appId,
      table.resource,
    ),
    byOwner: index("records_owner_idx").on(table.ownerId),
  }),
);

export type RecordRow = typeof recordsTable.$inferSelect;
export type InsertRecordRow = typeof recordsTable.$inferInsert;
