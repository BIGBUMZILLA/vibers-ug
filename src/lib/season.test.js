import { describe, expect, test } from "bun:test";
import { seasonForDate } from "./season";
import { calendarMonth, holidaySnapshot } from "./holiday";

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

describe("Kampala holiday countdown calendar", () => {
  test("December 3 shows 22 days to Christmas and 29 to New Year", () => {
    const snapshot = holidaySnapshot(new Date("2026-12-03T12:00:00Z"));
    expect(snapshot.holidays[0].daysLeft).toBe(22);
    expect(snapshot.holidays[1].daysLeft).toBe(29);
  });
  test("Christmas and New Year show zero days on the holiday itself", () => {
    expect(holidaySnapshot(new Date("2026-12-25T12:00:00Z")).holidays[0].daysLeft).toBe(0);
    expect(holidaySnapshot(new Date("2026-12-31T22:00:00Z")).holidays[1].daysLeft).toBe(0);
  });
  test("December 2026 and January 2027 calendars include every date", () => {
    expect(calendarMonth(2026, 12).filter(Boolean)).toHaveLength(31);
    expect(calendarMonth(2027, 1).filter(Boolean)).toHaveLength(31);
  });
});