const WEEKDAYS_LONG = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const WEEKDAYS_SHORT_MON_FIRST = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

const MONTHS_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns local calendar date as YYYY-MM-DD (never UTC, avoiding Brazil UTC-3 evening shift).
 */
export function getLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Validates YYYY-MM-DD and clamps future/invalid dates to todayKey (local).
 */
export function clampToTodayOrPast(
  dateKey: string,
  todayKey: string = getLocalDateKey()
): string {
  const parsed = parseLocalDateKey(dateKey);
  if (Number.isNaN(parsed.getTime())) return todayKey;
  const normalized = getLocalDateKey(parsed);
  return normalized > todayKey ? todayKey : normalized;
}

/**
 * Parses YYYY-MM-DD into a local Date at midnight.
 */
export function parseLocalDateKey(key: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return new Date(NaN);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(year, month - 1, day);
}

export function formatFullDatePtBr(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  if (Number.isNaN(date.getTime())) return dateKey;
  return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]}`;
}

export function formatShortDatePtBr(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  if (Number.isNaN(date.getTime())) return dateKey;
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

export function formatMonthYearPtBr(year: number, monthIndex: number): string {
  const name = MONTHS_LONG[monthIndex] ?? '';
  const capitalized = name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
  return `${capitalized} ${year}`;
}

export interface WeekDayInfo {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  isToday: boolean;
}

/**
 * Returns Monday–Sunday of the week containing referenceDate.
 */
export function getCurrentWeekDays(referenceDate: Date = new Date()): WeekDayInfo[] {
  const todayKey = getLocalDateKey(referenceDate);
  const jsDay = referenceDate.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;

  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + mondayOffset
  );

  return WEEKDAYS_SHORT_MON_FIRST.map((weekdayShort, index) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
    const dateKey = getLocalDateKey(d);
    return {
      dateKey,
      weekdayShort,
      dayNumber: d.getDate(),
      isToday: dateKey === todayKey,
    };
  });
}

export interface CalendarCell {
  dateKey: string | null;
  dayNumber: number | null;
  isToday: boolean;
}

/**
 * Returns Monday-aligned cells for the given year & 0-based monthIndex.
 */
export function getMonthCalendarGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
  const totalDays = lastDay.getDate();
  const todayKey = getLocalDateKey();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateKey: null, dayNumber: null, isToday: false });
  }
  for (let day = 1; day <= totalDays; day++) {
    const dateKey = `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
    cells.push({ dateKey, dayNumber: day, isToday: dateKey === todayKey });
  }
  return cells;
}

export { WEEKDAYS_SHORT_MON_FIRST };
