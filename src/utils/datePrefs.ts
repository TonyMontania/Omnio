import { locale } from '../i18n'

export type WeekStart = 'auto' | 'monday' | 'sunday' | 'saturday'
export type DateOrder = 'auto' | 'dmy' | 'mdy' | 'ymd'

let weekStart: WeekStart = 'auto'
let dateOrder: DateOrder = 'auto'

export function setDatePrefs(week: WeekStart | undefined, order: DateOrder | undefined) {
  weekStart = week ?? 'auto'
  dateOrder = order ?? 'auto'
}

export function firstWeekday(): number {
  if (weekStart === 'sunday') return 0
  if (weekStart === 'saturday') return 6
  if (weekStart === 'monday') return 1
  return locale().startsWith('en-US') ? 0 : 1
}

export function orderWeek<T>(mondayFirst: readonly T[]): T[] {
  const shift = (firstWeekday() + 6) % 7
  return [...mondayFirst.slice(shift), ...mondayFirst.slice(0, shift)]
}

export function leadingBlanks(firstOfMonth: Date): number {
  return (firstOfMonth.getDay() - firstWeekday() + 7) % 7
}

const pad = (n: number) => String(n).padStart(2, '0')

export function shortDate(d: Date): string {
  if (Number.isNaN(d.getTime())) return ''
  const day = pad(d.getDate()), month = pad(d.getMonth() + 1), year = d.getFullYear()
  if (dateOrder === 'dmy') return `${day}/${month}/${year}`
  if (dateOrder === 'mdy') return `${month}/${day}/${year}`
  if (dateOrder === 'ymd') return `${year}-${month}-${day}`
  return d.toLocaleDateString(locale())
}
