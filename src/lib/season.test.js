import { describe, expect, test } from "bun:test";
import { seasonForDate } from "./season";

describe("automatic Kampala seasonal calendar", () => {
  test("Christmas starts December 1 and includes Christmas Day", () => {
    expect(seasonForDate(new Date("2026-11-30T21:00:00Z"))).toBe("christmas");
    expect(seasonForDate(new Date("2026-12-25T12:00:00Z"))).toBe("christmas");
  });
  test("December ends automatically at Kampala midnight", () => {
    expect(seasonForDate(new Date("2026-12-31T20:59:59Z"))).toBe("christmas");
    expect(seasonForDate(new Date("2026-12-31T21:00:00Z"))).toBe("new-year");
  });
  test("regular appearance returns after January 7", () => {
    expect(seasonForDate(new Date("2027-01-08T00:00:00Z"))).toBe("everyday");
    expect(seasonForDate(new Date("2026-07-01T12:00:00Z"))).toBe("everyday");
  });
});