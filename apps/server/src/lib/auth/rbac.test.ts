import { describe, it, expect } from "vitest";
import { hasRole, requireRole } from "./rbac";

function userWithRole(role: string) {
  return { role } as { role: string };
}

describe("hasRole", () => {
  it("ranks admin above family_manager above household_member", () => {
    expect(hasRole(userWithRole("admin"), "household_member")).toBe(true);
    expect(hasRole(userWithRole("admin"), "family_manager")).toBe(true);
    expect(hasRole(userWithRole("admin"), "admin")).toBe(true);
    expect(hasRole(userWithRole("family_manager"), "admin")).toBe(false);
    expect(hasRole(userWithRole("family_manager"), "family_manager")).toBe(true);
    expect(hasRole(userWithRole("household_member"), "family_manager")).toBe(false);
  });

  it("treats an unrecognized legacy role value as the lowest tier", () => {
    expect(hasRole(userWithRole("member"), "household_member")).toBe(true);
    expect(hasRole(userWithRole("member"), "family_manager")).toBe(false);
  });
});

describe("requireRole", () => {
  it("returns null when the user meets the minimum role", async () => {
    const result = requireRole({ user: userWithRole("admin") as never }, "family_manager");
    expect(result).toBeNull();
  });

  it("returns a 403 response when the user is below the minimum role", async () => {
    const result = requireRole({ user: userWithRole("household_member") as never }, "family_manager");
    expect(result).not.toBeNull();
    expect(result?.status).toBe(403);
    const body = await result!.json();
    expect(body.error.code).toBe("FORBIDDEN");
  });
});
