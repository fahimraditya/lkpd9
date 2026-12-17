import { renderToStaticMarkup } from 'react-dom/server'
import { ProfileMenu } from '../src/components/ProfileMenu'
import { Settings } from '../src/pages/Settings'
import { sortClientsByNeed } from '../src/pages/AdvisorStudents'

const actions = new Proxy({}, { get: () => () => {} }) as any

function profile(over: object = {}) {
  return {
    display_name: 'Alya Rahma',
    suggested_name: 'Alya Rahma',
    onboarding_completed: true,
    share_progress: false,
    is_advisor: false,
    advisor_bio: '',
    advisor_subject: '',
    ...over,
  }
}

function state(over: object = {}) {
  return {
    profile: profile(),
    workspace: { id: 'w1', subject: 'History', subjects: ['History', 'Biology', 'Chemistry', 'Math AA'] },
    ...over,
  } as any
}

const menu = renderToStaticMarkup(
  <ProfileMenu
    displayName="Alya Rahma"
    roleLabel="Siswa"
    isAdvisor={false}
    email="alya@contoh.test"
    onSignOut={() => {}}
  />,
)
const menuCompact = renderToStaticMarkup(
  <ProfileMenu
    displayName="Alya Rahma"
    roleLabel="Advisor"
    isAdvisor
    detail="History"
    compact
    onSignOut={() => {}}
  />,
)
const off = renderToStaticMarkup(
  <Settings state={state()} actions={actions} email="alya@contoh.test" />,
)
const on = renderToStaticMarkup(
  <Settings
    state={state({
      profile: profile({ share_progress: true, is_advisor: true, advisor_subject: 'History', advisor_bio: 'Siap bantu' }),
    })}
    actions={actions}
  />,
)

const checks: [string, boolean][] = [
  ['profile trigger announces a popup', menu.includes('aria-haspopup="true"')],
  ['profile trigger starts collapsed', menu.includes('aria-expanded="false"')],
  ['menu links to settings', menu.includes('href="#/settings"')],
  ['menu links to My IA and Advisor', menu.includes('href="#/my-ia"') && menu.includes('href="#/advisor"')],
  ['student menu says Call My Advisor', menu.includes('Call My Advisor') && !menu.includes('Meet Your Client')],
  ['advisor menu says Meet Your Client', menuCompact.includes('Meet Your Client')],
  ['settings has advisor profile form for students', off.includes('Simpan profil') && !off.includes('Aktifkan advisor')],
  ['settings advisor sees save profile button', on.includes('Simpan profil') && !on.includes('Nonaktifkan advisor')],
  ['menu shows the sign-out action', menu.includes('Keluar')],
  ['menu shows role', menu.includes('Siswa')],
  ['compact trigger is labelled for AT', menuCompact.includes('Menu profil Alya Rahma')],
  ['compact menu shows advisor subject', menuCompact.includes('Advisor · History')],
  ['settings has system/light/dark radios', off.includes('value="system"') && off.includes('value="light"') && off.includes('value="dark"')],
  ['settings theme defaults to system checked', off.includes('checked="" value="system"')],
  ['share switch off state renders unchecked', off.includes('aria-checked="false"')],
  ['share switch on state renders checked', on.includes('aria-checked="true"')],
  ['settings shows advisor status text', on.includes('Advisor · History') || on.includes('advisor untuk History')],
  ['advisor profile name reads Advisor', on.includes('<dd>Advisor</dd>')],
  ['settings shows email when provided', off.includes('alya@contoh.test')],
  ['settings preselects current subjects checked', off.includes('type="checkbox"') && off.includes('checked')],
  [
    'clients needing attention sort first',
    sortClientsByNeed([
      { display_name: 'Sepi', open_comments: 0, updated_at: '2026-01-02' },
      { display_name: 'Butuh', open_comments: 3, updated_at: '2026-01-01' },
    ] as any)[0].display_name === 'Butuh',
  ],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
}
if (failed) throw new Error(`${failed} settings render checks failed`)
console.log('settings render checks passed')
