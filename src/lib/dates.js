export const DEFAULT_CALENDAR_YEAR = 2026;
export const DEFAULT_ACADEMIC_YEAR = "2026–27";

/**
 * Returns the calendar year and month (1–12) in IST (Asia/Kolkata).
 */
export function getIstDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);

  const year = Number(
    parts.find((part) => part.type === "year")?.value ?? DEFAULT_CALENDAR_YEAR,
  );
  const month = Number(
    parts.find((part) => part.type === "month")?.value ?? 8,
  );

  return { year, month };
}

/**
 * Calendar year in IST (e.g. 2026 → 2027 on Jan 1).
 */
export function getCalendarYear(date = new Date()) {
  return getIstDateParts(date).year;
}

/**
 * DTU / Hostel academic session label (August–July cycle).
 * Aug 2026 – Jul 2027 => "2026–27"; Aug 2027 – Jul 2028 => "2027–28".
 */
export function getAcademicYearLabel(date = new Date()) {
  const { year, month } = getIstDateParts(date);
  const startYear = month >= 8 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}–${endShort}`;
}
