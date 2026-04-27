import {
  pgTable,
  text,
  timestamp,
  jsonb,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const appsTable = pgTable(
  "apps",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    config: jsonb("config").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    ownerSlugIdx: uniqueIndex("apps_owner_slug_idx").on(
      table.ownerId,
      table.slug,
    ),
  }),
);

export type AppRow = typeof appsTable.$inferSelect;
export type InsertAppRow = typeof appsTable.$inferInsert;
