import { renderToStaticMarkup } from 'react-dom/server'
import {
  Leaderboard,
  matchesSubject,
  sortActiveRows,
  sortAdvisorRows,
  sortProgressRows,
} from '../src/pages/Leaderboard'

const progress = [
  { display_name: 'Budi', subject: 'Physics', subjects: ['Physics', 'History'], overall: 40, completed_required: 5, total_required: 10, updated_at: '' },
  { display_name: 'Alya', subject: 'History', subjects: ['History', 'Math AA'], overall: 80, completed_required: 9, total_required: 10, updated_at: '' },
] as any

const advisors = [
  { display_name: 'Citra', advisor_subject: 'Biology', subject: 'Biology', bio: '', overall: 90, students_helped: 1 },
  { display_name: 'Dodi', advisor_subject: 'History', subject: 'History', bio: '', overall: 50, students_helped: 5 },
] as any

const active = [
  { display_name: 'Eka', subject: 'Math AI', subjects: ['Math AI'], overall: 70, active_events_30d: 2, completed_required: 7, total_required: 10, updated_at: '' },
  { display_name: 'Fajar', subject: 'History', subjects: ['History'], overall: 30, active_events_30d: 9, completed_required: 4, total_required: 10, updated_at: '' },
] as any

const html = renderToStaticMarkup(<Leaderboard />)

const checks: [string, boolean][] = [
  ['matchesSubject accepts empty filter', matchesSubject(['History'], '')],
  ['matchesSubject matches any chosen subject', matchesSubject(['History', 'Math AA'], 'Math AA')],
  ['matchesSubject rejects other subjects', !matchesSubject(['History'], 'Physics')],
  ['progress sort defaults to highest overall first', sortProgressRows(progress, 'overall-desc')[0].display_name === 'Alya'],
  ['progress sort by name', sortProgressRows(progress, 'name')[0].display_name === 'Alya'],
  ['advisor sort by helped first', sortAdvisorRows(advisors, 'helped-desc')[0].display_name === 'Dodi'],
  ['active sort by events first', sortActiveRows(active, 'events-desc')[0].display_name === 'Fajar'],
  ['renders category tabs', html.includes('Progres Tertinggi') && html.includes('Advisor Terbaik') && html.includes('Paling Rajin')],
  ['renders subject filter chips', html.includes('Semua subject') && html.includes('Chemistry')],
  ['renders sort select', html.includes('Urutkan')],
  ['renders loading skeleton state', html.includes('Memuat leaderboard')],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
}
if (failed) throw new Error(`${failed} leaderboard checks failed`)
console.log('leaderboard checks passed')
