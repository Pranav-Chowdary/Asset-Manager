import { db, notificationsTable } from "@workspace/db";
import { newId } from "./ids";

interface NotifyArgs {
  userId: string;
  appId?: string | null;
  kind: string;
  title: string;
  body?: string | null;
}

export async function notify({
  userId,
  appId,
  kind,
  title,
  body,
}: NotifyArgs): Promise<void> {
  try {
    await db.insert(notificationsTable).values({
      id: newId("ntf"),
      userId,
      appId: appId ?? null,
      kind,
      title,
      body: body ?? null,
    });
  } catch {
    // notifications are best-effort; don't break the request
  }
}
