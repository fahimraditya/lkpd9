import { renderToStaticMarkup } from 'react-dom/server'
import { MyIa } from '../src/pages/MyIa'

const base = {
  profile: {
    display_name: 'Alya',
    suggested_name: 'Alya',
    onboarding_completed: true,
    share_progress: false,
    is_advisor: false,
    advisor_bio: '',
    advisor_subject: '',
  },
  workspace: {
    id: 'w1',
    research_question: 'Bagaimana dampak media sosial?',
    subject: 'History',
    subjects: ['History', 'Biology', 'Chemistry', 'Math AA'],
    stage: 'Riset',
    updated_at: new Date().toISOString(),
    sections: [],
    events: [],
    sources: [],
    milestones: [],
  },
} as any

const actions = new Proxy({}, { get: () => () => {} }) as any

function render(share: boolean) {
  return renderToStaticMarkup(
    <MyIa
      state={{ ...base, profile: { ...base.profile, share_progress: share } }}
      tab="ringkasan"
      actions={actions}
    />,
  )
}

const off = render(false)
const on = render(true)

const checks: [string, boolean][] = [
  ['toggle shows Hanya saya when private', off.includes('Hanya saya')],
  ['toggle shows Leaderboard when shared', on.includes('Leaderboard')],
  ['toggle reflects state via data-shared', off.includes('data-shared="false"') && on.includes('data-shared="true"')],
  ['toggle is pressed only when shared', off.includes('aria-pressed="false"') && on.includes('aria-pressed="true"')],
  ['subject picker renders current subjects checked', off.includes('type="checkbox"') && off.includes('checked') && off.includes('History')],
  ['no comment alert when there are no comments', !off.includes('komentar advisor belum selesai')],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
}
if (failed) throw new Error(`${failed} render checks failed`)
console.log('render checks passed')
