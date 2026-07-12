import { randomUUID } from "node:crypto";
import { type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { CreateTaskSchema } from "@home-cms/shared";
import { requireAuth } from "@/lib/auth/middleware";
import { db } from "@/lib/db/client";
import { tasks, familyMembers } from "@/lib/db/schema";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const allTasks = await db.select().from(tasks);
  return ok(allTasks);
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const body = await request.json().catch(() => null);
  const parsed = CreateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return err(ErrorCodes.VALIDATION_ERROR, parsed.error.message, 400);
  }

  const creatorMember = await db.query.familyMembers.findFirst({
    where: eq(familyMembers.userId, authResult.user.id),
  });

  const task = {
    id: randomUUID(),
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    dueAt: parsed.data.dueAt ?? null,
    assignedMemberId: parsed.data.assignedMemberId ?? null,
    completedAt: null,
    createdByMemberId: creatorMember?.id ?? null,
  };
  await db.insert(tasks).values(task);

  return ok(task, 201);
}
