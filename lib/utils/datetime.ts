import { format, formatInTimeZone } from 'date-fns-tz'
import { parseISO, addMinutes } from 'date-fns'

export const PH_TIMEZONE = 'Asia/Manila'

export function toPhTime(date: string | Date): Date {
  const d = typeof date === 'string' ? parseISO(date) : date
  return d
}

export function formatPhDate(date: string | Date, fmt = 'MMM d, yyyy'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatInTimeZone(d, PH_TIMEZONE, fmt)
}

export function formatPhTime(date: string | Date, fmt = 'h:mm a'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return formatInTimeZone(d, PH_TIMEZONE, fmt)
}

export function formatPhDateTime(date: string | Date): string {
  return formatPhDate(date, 'MMM d, yyyy h:mm a')
}

export function addDurationToDate(date: string | Date, minutes: number): Date {
  const d = typeof date === 'string' ? parseISO(date) : date
  return addMinutes(d, minutes)
}

export function normalizePHPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('63')) return '0' + digits.slice(2)
  if (digits.startsWith('9') && digits.length === 10) return '0' + digits
  return digits
}

export function isValidPHPhone(phone: string): boolean {
  const normalized = normalizePHPhone(phone)
  return /^09\d{9}$/.test(normalized)
}

export function generateTimeSlots(
  startHour: number,
  endHour: number,
  intervalMinutes = 30
): string[] {
  const slots: string[] = []
  let current = startHour * 60
  const end = endHour * 60
  while (current < end) {
    const h = Math.floor(current / 60)
    const m = current % 60
    const ampm = h < 12 ? 'AM' : 'PM'
    const displayH = h % 12 === 0 ? 12 : h % 12
    slots.push(`${displayH}:${m.toString().padStart(2, '0')} ${ampm}`)
    current += intervalMinutes
  }
  return slots
}
