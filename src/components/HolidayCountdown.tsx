import { useEffect, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import {
  calendarMonth,
  holidaySnapshot,
  sameCalendarDate,
  type Holiday,
  type CalendarDate,
} from "@/lib/holiday";
import { useSeason } from "@/components/SeasonalDecor";
import { Button } from "@/components/ui/button";

type Snapshot = ReturnType<typeof holidaySnapshot>;

function monthLabel(date: CalendarDate) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(date.year, date.month - 1, 1)));
}

function HolidayMonth({ holiday, today }: { holiday: Holiday; today: CalendarDate }) {
  const days = calendarMonth(holiday.date.year, holiday.date.month);
  return (
    <article className="min-w-0 rounded-lg border border-border/80 bg-background/60 p-2">
      <div className="flex items-baseline justify-between gap-1">
        <h2 className="shrink-0 font-display text-[9px] font-bold uppercase">{holiday.name}</h2>
        <p className="shrink-0 text-[8px] text-muted-foreground">
          {holiday.date.day} {holiday.id === "christmas" ? "Dec" : "Jan"}
        </p>
      </div>
      <p className="mt-1 flex items-baseline gap-1 text-[9px] text-muted-foreground">
        <strong className="font-display text-2xl leading-none text-primary">{holiday.daysLeft}</strong>
        {holiday.daysLeft === 1 ? "day left" : "days left"}
      </p>
      <p className="mt-2 text-[8px] font-semibold uppercase text-muted-foreground">{monthLabel(holiday.date)}</p>
      <table className="mt-1 w-full table-fixed border-collapse text-center" aria-label={`${holiday.name} calendar`}>
        <thead>
          <tr>{["M", "T", "W", "T", "F", "S", "S"].map((day, index) => <th key={index} className="h-4 text-[7px] font-medium text-muted-foreground">{day}</th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.ceil(days.length / 7) }, (_, row) => (
            <tr key={row}>
              {days.slice(row * 7, row * 7 + 7).map((date, column) => (
                <td key={column} className="h-[18px] p-0">
                  {date && (
                    <span
                      className={`holiday-day ${sameCalendarDate(date, holiday.date) ? "holiday-day-target" : ""} ${sameCalendarDate(date, today) ? "holiday-day-today" : ""}`}
                      aria-label={sameCalendarDate(date, holiday.date) ? `${holiday.name}, ${date.day} ${monthLabel(date)}` : undefined}
                    >
                      {date.day}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export function HolidayCountdown({ snapshot }: { snapshot: Snapshot }) {
  return (
    <div className="rounded-xl border border-primary/25 bg-card p-3 shadow-lg" aria-label="Holiday countdown in Kampala time">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase"><CalendarDays className="h-3.5 w-3.5 text-primary" />Holiday calendar</p>
        <span className="text-[8px] uppercase text-muted-foreground">Kampala time</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {snapshot.holidays.map((holiday) => <HolidayMonth key={holiday.id} holiday={holiday} today={snapshot.today} />)}
      </div>
    </div>
  );
}

function useHolidaySnapshot(active: boolean) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  useEffect(() => {
    if (!active) return;
    const update = () => setSnapshot(holidaySnapshot(new Date()));
    update();
    const timer = window.setInterval(update, 60 * 60 * 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active]);
  return snapshot;
}

export function GlobalHolidayCountdown() {
  const season = useSeason();
  const active = season !== "everyday";
  const snapshot = useHolidaySnapshot(active);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  if (!snapshot) return null;
  const christmas = snapshot.holidays.find((holiday) => holiday.id === "christmas");
  const newYear = snapshot.holidays.find((holiday) => holiday.id === "new-year");

  return (
    <div className={`holiday-calendar-shell ${open ? "holiday-calendar-open" : ""}`}>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Open Christmas and New Year calendar"
        aria-expanded={open}
        aria-controls="holiday-calendar-panel"
        className="holiday-calendar-tab"
        title="Christmas and New Year countdown"
      >
        <CalendarDays />
        <span className="font-display text-[10px] font-bold">{christmas?.daysLeft}d</span>
        <span className="font-display text-[10px] font-bold">{newYear?.daysLeft}d</span>
      </Button>
      <button className="holiday-calendar-backdrop" aria-label="Close holiday calendar" onClick={() => setOpen(false)} />
      <aside id="holiday-calendar-panel" className="holiday-calendar-panel" aria-label="Christmas and New Year calendar">
        <div className="holiday-calendar-mobile-header">
          <span className="font-display text-xs font-bold">YOUR HOLIDAY COUNTDOWN</span>
          <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Close holiday calendar"><X /></Button>
        </div>
        <HolidayCountdown snapshot={snapshot} />
      </aside>
    </div>
  );
}
