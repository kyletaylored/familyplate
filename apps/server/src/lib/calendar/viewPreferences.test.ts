import { randomUUID } from "node:crypto";
import { describe, it, expect } from "vitest";
import { createFamilyMember } from "@/test/fixtures";
import { getViewPreference, upsertViewPreference } from "./viewPreferences";

describe("viewPreferences", () => {
  it("returns null before any preference has been saved", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    expect(await getViewPreference(memberId)).toBeNull();
  });

  it("creates a row on first save with the given fields plus defaults for the rest", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    const saved = await upsertViewPreference(memberId, { defaultView: "month" });

    expect(saved.defaultView).toBe("month");
    expect(saved.filterEvents).toBe(true);
    expect(saved.filterChores).toBe(false);

    const reloaded = await getViewPreference(memberId);
    expect(reloaded?.defaultView).toBe("month");
  });

  it("merges a partial update into the existing row without clobbering other fields", async () => {
    const memberId = await createFamilyMember(`Member ${randomUUID().slice(0, 8)}`);
    await upsertViewPreference(memberId, { defaultView: "agenda", filterChores: true });
    const merged = await upsertViewPreference(memberId, { filterEvents: false });

    expect(merged.defaultView).toBe("agenda"); // untouched by the second call
    expect(merged.filterChores).toBe(true); // untouched by the second call
    expect(merged.filterEvents).toBe(false); // the actual update
  });
});
