export type CalendarDate = { year: number; month: number; day: number };
export type Holiday = {
  id: "christmas" | "new-year";
  name: string;
  date: CalendarDate;
  daysLeft: number;
};

export function kampalaDate(date: Date): CalendarDate {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Kampala",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day") };
}

function dateNumber(date: CalendarDate) {
  return Date.UTC(date.year, date.month - 1, date.day) / 86_400_000;
}

function nextOccurrence(today: CalendarDate, month: number, day: number): CalendarDate {
  const candidate = { year: today.year, month, day };
  return dateNumber(candidate) >= dateNumber(today) ? candidate : { ...candidate, year: today.year + 1 };
}

export function holidaySnapshot(date: Date) {
  const today = kampalaDate(date);
  const dates = [
    { id: "christmas" as const, name: "Christmas", date: nextOccurrence(today, 12, 25) },
    { id: "new-year" as const, name: "New Year", date: nextOccurrence(today, 1, 1) },
  ];
  return {
    today,
    holidays: dates.map((holiday) => ({
      ...holiday,
      daysLeft: dateNumber(holiday.date) - dateNumber(today),
    })),
  };
}

export function calendarMonth(year: number, month: number): (CalendarDate | null)[] {
  const mondayOffset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [
    ...Array.from({ length: mondayOffset }, () => null),
    ...Array.from({ length: days }, (_, index) => ({ year, month, day: index + 1 })),
  ];
}

export function sameCalendarDate(a: CalendarDate, b: CalendarDate) {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}
