import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { bearerAuth, commonErrors, jsonResponse } from "../common";
import { Schemas } from "../components";

export function registerNotificationPaths(registry: OpenAPIRegistry) {
  registry.registerPath({
    method: "get",
    path: "/notifications",
    tags: ["Notifications"],
    summary: "Get the signed-in member's notifications (bell dropdown)",
    description:
      "Merges persisted notifications (chore_completed, reward_redeemed, ...) with ephemeral " +
      "\"due soon\" ones computed fresh on every request from tasks.dueAt (never stored — there's " +
      "no scheduled-job infra in this codebase yet). Sorted newest first, capped at 50 persisted " +
      "rows. Returns an empty array if the account has no linked family member.",
    security: bearerAuth,
    responses: {
      200: jsonResponse(z.array(Schemas.Notification), "Merged, sorted notifications"),
      401: commonErrors[401],
    },
  });

  registry.registerPath({
    method: "post",
    path: "/notifications/{id}/read",
    tags: ["Notifications"],
    summary: "Mark a single notification read",
    description:
      "A no-op (200, not an error) for synthesized \"due soon\" notification ids (prefixed " +
      "\"task-due:\") — those have no backing row to update.",
    security: bearerAuth,
    request: { params: z.object({ id: z.string() }) },
    responses: {
      200: jsonResponse(z.object({}), "Marked read (or no-op for a synthesized id)"),
      401: commonErrors[401],
    },
  });

  registry.registerPath({
    method: "post",
    path: "/notifications/read-all",
    tags: ["Notifications"],
    summary: "Mark all of the signed-in member's unread notifications read",
    security: bearerAuth,
    responses: {
      200: jsonResponse(z.object({}), "All unread notifications marked read"),
      401: commonErrors[401],
    },
  });
}
