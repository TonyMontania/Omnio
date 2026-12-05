// How dates and weeks are shown: which day a week starts on and the order
// of day, month and year in short dates. Set from Settings → Appearance;
// "auto" follows the interface language.

import { locale } from '../i18n'

export type WeekStart = 'auto' | 'monday' | 'sunday' | 'saturday'
export type DateOrder = 'auto' | 'dmy' | 'mdy' | 'ymd'

let weekStart: WeekStart = 'auto'
let dateOrder: DateOrder = 'auto'

export function setDatePrefs(week: WeekStart | undefined, order: DateOrder | undefined) {
  weekStart = week ?? 'auto'
  dateOrder = order ?? 'auto'
}

/** First day of the week as a `Date#getDay()` index (0 = Sunday). */
export function firstWeekday(): number {
  if (weekStart === 'sunday') return 0
  if (weekStart === 'saturday') return 6
  if (weekStart === 'monday') return 1
  return locale().startsWith('en-US') ? 0 : 1
}

/** Reorders seven days given Monday-first so the week starts on the chosen day. */
export function orderWeek<T>(mondayFirst: readonly T[]): T[] {
  const shift = (firstWeekday() + 6) % 7
  return [...mondayFirst.slice(shift), ...mondayFirst.slice(0, shift)]
}

/** Empty cells before day 1 in a month grid. */
export function leadingBlanks(firstOfMonth: Date): number {
  return (firstOfMonth.getDay() - firstWeekday() + 7) % 7
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A short numeric date (31/01/2026, 01/31/2026, 2026-01-31) or the language's own. */
export function shortDate(d: Date): string {
  if (Number.isNaN(d.getTime())) return ''
  const day = pad(d.getDate()), month = pad(d.getMonth() + 1), year = d.getFullYear()
  if (dateOrder === 'dmy') return `${day}/${month}/${year}`
  if (dateOrder === 'mdy') return `${month}/${day}/${year}`
  if (dateOrder === 'ymd') return `${year}-${month}-${day}`
  return d.toLocaleDateString(locale())
}
