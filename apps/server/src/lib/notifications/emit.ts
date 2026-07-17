import { randomUUID } from "node:crypto";
import { db } from "@/lib/db/client";
import { notifications } from "@/lib/db/schema";

export interface EmitNotificationParams {
  memberId: string;
  type: string;
  title: string;
  body?: string;
  linkHref?: string;
  sourceType?: string;
  sourceId?: string;
}

// The single write path for persisted notifications — called from the
// specific mutation routes that should notify someone (chore completion,
// reward redemption), rather than scattering `db.insert(notifications)`
// calls across route handlers.
export async function emitNotification(params: EmitNotificationParams): Promise<void> {
  await db.insert(notifications).values({
    id: randomUUID(),
    memberId: params.memberId,
    type: params.type,
    title: params.title,
    body: params.body ?? null,
    linkHref: params.linkHref ?? null,
    sourceType: params.sourceType ?? null,
    sourceId: params.sourceId ?? null,
  });
}
