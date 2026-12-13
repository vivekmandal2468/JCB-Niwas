"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_CALENDAR_YEAR,
  getAcademicYearLabel,
  getCalendarYear,
} from "@/lib/dates";

/**
 * Hydration-safe hook for Next.js 16 Cache Components that automatically
 * advances calendar year (Jan 1 IST) and academic session (Aug 1 IST).
 */
export function useDynamicDates() {
  const [dates, setDates] = useState({
    calendarYear: DEFAULT_CALENDAR_YEAR,
    academicYear: DEFAULT_ACADEMIC_YEAR,
  });

  useEffect(() => {
    const now = new Date();
    setDates({
      calendarYear: getCalendarYear(now),
      academicYear: getAcademicYearLabel(now),
    });
  }, []);

  return dates;
}
