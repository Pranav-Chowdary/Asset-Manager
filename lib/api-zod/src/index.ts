// Re-export Zod schemas (request bodies, params, response shapes) from the
// generated api.ts. These are runtime values used by the server for validation.
export * from "./generated/api";

// Re-export plain TypeScript types of the domain models (no runtime).
// Some names overlap with Zod schemas above (e.g. CreateAppBody) so we
// re-export the non-conflicting type names explicitly to avoid TS2308.
export type { App } from "./generated/types/app";
export type { AppConfig } from "./generated/types/appConfig";
export type { AppSummary } from "./generated/types/appSummary";
export type { AppSummaryResourcesItem } from "./generated/types/appSummaryResourcesItem";
export type { CreateAppBodyConfig } from "./generated/types/createAppBodyConfig";
export type { CreateRecordBodyData } from "./generated/types/createRecordBodyData";
export type { HealthStatus } from "./generated/types/healthStatus";
export type { ImportCsvBodyMapping } from "./generated/types/importCsvBodyMapping";
export type { ImportCsvBodyRowsItem } from "./generated/types/importCsvBodyRowsItem";
export type { ImportResult } from "./generated/types/importResult";
export type { ImportResultErrorsItem } from "./generated/types/importResultErrorsItem";
export type { MarkAllNotificationsRead200 } from "./generated/types/markAllNotificationsRead200";
export type { Me } from "./generated/types/me";
export type { Notification } from "./generated/types/notification";
export type { Record as RecordModel } from "./generated/types/record";
export type { RecordData } from "./generated/types/recordData";
export type { UpdateAppBodyConfig } from "./generated/types/updateAppBodyConfig";
export type { UpdateRecordBodyData } from "./generated/types/updateRecordBodyData";
