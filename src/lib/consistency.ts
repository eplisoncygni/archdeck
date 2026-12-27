export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalDateKey(dt);
}

export interface DayDot {
  dateKey: string;
  label: string;
  active: boolean;
  isToday: boolean;
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function getLast7Days(activityLog: string[], todayKey: string = getLocalDateKey()): DayDot[] {
  const activeSet = new Set(activityLog);
  const [y, m, d] = todayKey.split('-').map(Number);
  const dots: DayDot[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(y, m - 1, d - offset);
    const key = getLocalDateKey(dt);
    dots.push({
      dateKey: key,
      label: DAY_LETTERS[dt.getDay()],
      active: activeSet.has(key),
      isToday: offset === 0,
    });
  }
  return dots;
}

export function countActiveInLast7(activityLog: string[], todayKey: string = getLocalDateKey()): number {
  return getLast7Days(activityLog, todayKey).filter((d) => d.active).length;
}
