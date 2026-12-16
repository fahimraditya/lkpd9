import type { FrameworkSection, ItemStatus, SourceKind, SourceStatus } from './types'

const JAKARTA = 'Asia/Jakarta'

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  todo: 'Belum dimulai',
  in_progress: 'Sedang dikerjakan',
  done: 'Selesai',
}

export const SOURCE_STATUS_LABEL: Record<SourceStatus, string> = {
  to_read: 'Belum dibaca',
  reading: 'Sedang dibaca',
  read: 'Sudah dibaca',
}

export const SOURCE_KIND_LABEL: Record<SourceKind, string> = {
  book: 'Buku',
  article: 'Artikel',
  journal: 'Jurnal',
  web: 'Situs web',
  other: 'Lainnya',
}

function calendarDate(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

export function formatDayMonth(isoDate: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(calendarDate(isoDate))
}

export function formatCalendarDate(isoDate: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(calendarDate(isoDate))
}

export function formatLongDate(isoDate: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(calendarDate(isoDate))
}

export function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    timeZone: JAKARTA,
  }).format(new Date(iso))
}

export function formatTopbarDate(now = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: JAKARTA,
  }).format(now)
}

export function todayInJakarta(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: JAKARTA,
  }).format(now)
}

export function daysUntil(isoDate: string, now = new Date()): number {
  const [year, month, day] = isoDate.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = todayInJakarta(now).split('-').map(Number)
  return Math.round(
    (Date.UTC(year, month - 1, day) - Date.UTC(todayYear, todayMonth - 1, todayDay)) /
      86_400_000,
  )
}

export function deadlineNote(isoDate: string, now = new Date()): string {
  const days = daysUntil(isoDate, now)
  if (days > 0) return `${days} hari lagi`
  if (days === 0) return 'Hari ini'
  if (days === -1) return 'Lewat 1 hari'
  return `Lewat ${Math.abs(days)} hari`
}

export function greetingForNow(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: JAKARTA,
    }).format(now),
  )
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

export function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName.trim()
}

export function initials(displayName: string): string {
  const words = displayName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join('').toUpperCase()
  return `${Array.from(words[0])[0]}${Array.from(words[1])[0]}`.toUpperCase()
}

export interface SectionProgress {
  done: number
  total: number
  inProgress: boolean
  isComplete: boolean
  label: string
}

export function sectionProgress(section: FrameworkSection): SectionProgress {
  const required = section.items.filter((item) => item.is_required)
  const done = required.filter((item) => item.status === 'done').length
  const total = required.length
  const inProgress = required.some((item) => item.status === 'in_progress')
  const isComplete = total > 0 && done === total

  let label = 'Belum dimulai'
  if (isComplete) label = 'Selesai'
  else if (done > 0) label = `${done} dari ${total} bagian`
  else if (inProgress) label = 'Sedang dikerjakan'

  return { done, total, inProgress, isComplete, label }
}
