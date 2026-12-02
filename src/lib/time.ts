import { INTL_LOCALE, type Locale } from "@/i18n/locales";

const TIME_ZONE = "Europe/Berlin";
const HOUR_MS = 60 * 60 * 1000;

// en-CA formats as YYYY-MM-DD.
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day of the instant in Europe/Berlin, as 'YYYY-MM-DD'. */
export function dayKey(d: Date): string {
  return dayFormat.format(d);
}

/** First instant of the Berlin day containing `d`. */
export function dayStart(d: Date): Date {
  const key = dayKey(d);
  // A Berlin day is 23 to 25 hours long, so the day began within 25h before `d`.
  // Find the first millisecond whose Berlin day is `key`.
  let lo = d.getTime() - 25 * HOUR_MS; // not in the day (or an earlier day)
  let hi = d.getTime(); // in the day
  while (hi - lo > 1) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (dayKey(new Date(mid)) === key) hi = mid;
    else lo = mid;
  }
  return new Date(hi);
}

/** Last millisecond of the Berlin day containing `d`. */
export function dayEnd(d: Date): Date {
  // 36h after the start is always inside the next Berlin day (days last 23-25h).
  const nextStart = dayStart(new Date(dayStart(d).getTime() + 36 * HOUR_MS));
  return new Date(nextStart.getTime() - 1);
}

/** Ein Formatter je Sprache: Intl.DateTimeFormat anzulegen kostet ein Vielfaches des Formatierens. */
function perLocale(options: Intl.DateTimeFormatOptions): Record<Locale, Intl.DateTimeFormat> {
  const format = (locale: Locale) => new Intl.DateTimeFormat(INTL_LOCALE[locale], { ...options, timeZone: "UTC" });
  return { de: format("de"), en: format("en") };
}

const dayMonth = perLocale({ day: "numeric", month: "long" });
const dayMonthYear = perLocale({ day: "numeric", month: "long", year: "numeric" });
const numericDate = perLocale({ day: "2-digit", month: "2-digit", year: "numeric" });
const weekdayDayMonth = perLocale({ weekday: "short", day: "numeric", month: "long" });

/** Mittag UTC des Tages: Mit timeZone UTC formatiert, ergibt das genau diesen Tag. */
function noonOf(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

/** Ein Berliner Tag als „14. Januar“ bzw. „14 January“, mit Jahr nur außerhalb des laufenden Jahres. */
export function formatDay(day: string, locale: Locale, now: Date): string {
  const withYear = day.slice(0, 4) !== dayKey(now).slice(0, 4);
  return (withYear ? dayMonthYear : dayMonth)[locale].format(noonOf(day));
}

/** Ein Berliner Tag numerisch mit Jahr, als „05.01.2026“ bzw. „05/01/2026“. */
export function formatDate(day: string, locale: Locale): string {
  return numericDate[locale].format(noonOf(day));
}

/** Ein Berliner Tag mit Wochentag, als „Mi., 2. Dezember“ bzw. „Wed 2 December“. */
export function formatWeekdayDay(day: string, locale: Locale): string {
  return weekdayDayMonth[locale].format(noonOf(day));
}
