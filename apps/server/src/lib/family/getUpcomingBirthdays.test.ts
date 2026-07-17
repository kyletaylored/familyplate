import { describe, it, expect } from "vitest";
import { computeUpcomingBirthdays } from "./getUpcomingBirthdays";

describe("computeUpcomingBirthdays", () => {
  it("ignores members with no birthday set", () => {
    const result = computeUpcomingBirthdays(
      [{ id: "1", name: "Alex", avatarColor: null, birthday: null }],
      "2026-01-01",
    );
    expect(result).toEqual([]);
  });

  it("computes days-until for a birthday later this year", () => {
    const result = computeUpcomingBirthdays(
      [{ id: "1", name: "Alex", avatarColor: "#fff", birthday: "01-10" }],
      "2026-01-01",
    );
    expect(result).toEqual([{ memberId: "1", name: "Alex", avatarColor: "#fff", birthday: "01-10", daysUntil: 9 }]);
  });

  it("wraps to next year when the birthday already passed this year", () => {
    const result = computeUpcomingBirthdays(
      [{ id: "1", name: "Alex", avatarColor: null, birthday: "01-01" }],
      "2026-06-01",
      400,
    );
    expect(result[0].daysUntil).toBe(214); // Jan 1 2027 from Jun 1 2026
  });

  it("treats today's birthday as 0 days until", () => {
    const result = computeUpcomingBirthdays(
      [{ id: "1", name: "Alex", avatarColor: null, birthday: "06-01" }],
      "2026-06-01",
    );
    expect(result[0].daysUntil).toBe(0);
  });

  it("excludes birthdays beyond the withinDays window and sorts ascending", () => {
    const result = computeUpcomingBirthdays(
      [
        { id: "far", name: "Far", avatarColor: null, birthday: "12-25" },
        { id: "near", name: "Near", avatarColor: null, birthday: "01-05" },
      ],
      "2026-01-01",
      30,
    );
    expect(result.map((r) => r.memberId)).toEqual(["near"]);
  });
});
