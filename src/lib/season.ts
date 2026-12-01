export type Season = "christmas" | "new-year" | "everyday";

/** Kampala's calendar, independent of a visitor's device timezone. */
export function seasonForDate(date: Date): Season {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Africa/Kampala", month: "numeric", day: "numeric",
  }).formatToParts(date);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  if (month === 12) return "christmas";
  if (month === 1 && day <= 7) return "new-year";
  return "everyday";
}