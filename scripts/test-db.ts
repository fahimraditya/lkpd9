import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

const migration1 = readFileSync(
  new URL('../supabase/migrations/20261215000000_initial.sql', import.meta.url),
  'utf8',
)
const migration2 = readFileSync(
  new URL('../supabase/migrations/20261215000100_features.sql', import.meta.url),
  'utf8',
)
const migration3 = readFileSync(
  new URL('../supabase/migrations/20261215000200_profile_fields.sql', import.meta.url),
  'utf8',
)
const migration4 = readFileSync(
  new URL('../supabase/migrations/20261215000300_advisor_scope.sql', import.meta.url),
  'utf8',
)
const migration5 = readFileSync(
  new URL('../supabase/migrations/20261215000400_advisor_strict.sql', import.meta.url),
  'utf8',
)
const migration6 = readFileSync(
  new URL('../supabase/migrations/20261215000500_subjects_four.sql', import.meta.url),
  'utf8',
)
const migration7 = readFileSync(
  new URL('../supabase/migrations/20261215000600_leaderboard_subjects.sql', import.meta.url),
  'utf8',
)
const migration8 = readFileSync(
  new URL('../supabase/migrations/20261215000700_leaderboard_rankings.sql', import.meta.url),
  'utf8',
)
const migration9 = readFileSync(
  new URL('../supabase/migrations/20261215000800_advisor_eligibility.sql', import.meta.url),
  'utf8',
)
const migration10 = readFileSync(
  new URL('../supabase/migrations/20261215000900_activity_7d.sql', import.meta.url),
  'utf8',
)
const migration11 = readFileSync(
  new URL('../supabase/migrations/20261215001000_client_applications.sql', import.meta.url),
  'utf8',
)
const migration12 = readFileSync(
  new URL('../supabase/migrations/20261215001100_advisor_platform.sql', import.meta.url),
  'utf8',
)
const migration13 = readFileSync(
  new URL('../supabase/migrations/20261215001200_showcase_era_admin.sql', import.meta.url),
  'utf8',
)
const migration14 = readFileSync(
  new URL('../supabase/migrations/20261225000000_ai_chat.sql', import.meta.url),
  'utf8',
)
const migration15 = readFileSync(
  new URL('../supabase/migrations/20261225000001_ai_tiers.sql', import.meta.url),
  'utf8',
)
const migration16 = readFileSync(
  new URL('../supabase/migrations/20261225000002_ai_sessions.sql', import.meta.url),
  'utf8',
)
const migration17 = readFileSync(
  new URL('../supabase/migrations/20261225000003_ai_quota_tiers.sql', import.meta.url),
  'utf8',
)

const db = new PGlite()
const USER_A = '11111111-1111-4111-8111-111111111111'
const USER_B = '22222222-2222-4222-8222-222222222222'
const USER_C = '33333333-3333-4333-8333-333333333333'
const USER_D = '44444444-4444-4444-8444-444444444444'

let passed = 0

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`FAIL: ${message}`)
  passed += 1
}

async function expectFailure(run: () => Promise<unknown>, expected: string) {
  try {
    await run()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    assert(
      message.includes(expected),
      `expected error containing "${expected}", got "${message}"`,
    )
    return
  }
  throw new Error(`FAIL: expected an error containing "${expected}"`)
}

async function callAs<T = Record<string, any>>(
  uid: string | null,
  fn: string,
  args: unknown[] = [],
): Promise<T> {
  await db.exec('set role authenticated')
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    uid ?? '',
  ])
  const placeholders = args.map((_, index) => `$${index + 1}`).join(', ')
  const result = await db.query<{ state: T }>(
    `select public.${fn}(${placeholders}) as state`,
    args,
  )
  return result.rows[0].state
}

await db.exec(`
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create function auth.uid() returns uuid
  language sql stable
  as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create role anon nologin;
  create role authenticated nologin;
  insert into auth.users (id, email, raw_user_meta_data) values
    ('${USER_A}', 'alya@contoh.test', '{"full_name":"Alya Rahma"}'),
    ('${USER_B}', 'budi@contoh.test', '{"full_name":"Budi Santoso"}'),
    ('${USER_C}', 'fahimraditya99@gmail.com', '{"full_name":"Super Admin"}'),
    ('${USER_D}', 'dewi@contoh.test', '{"full_name":"Dewi Lestari"}');
`)

await db.exec(migration1)
await db.exec(migration2)
await db.exec(migration3)
await db.exec(migration4)
await db.exec(migration5)
await db.exec(migration6)
await db.exec(migration7)
await db.exec(migration8)
await db.exec(migration9)
await db.exec(migration10)
await db.exec(migration11)
await db.exec(migration12)
await db.exec(migration13)
await db.exec(migration14)
await db.exec(migration15)
await db.exec(migration16)
await db.exec(migration17)

// Authentication and onboarding ------------------------------------------------

const freshA = await callAs(USER_A, 'get_my_state')
assert(freshA.profile.onboarding_completed === false, 'new user is not onboarded')
assert(freshA.profile.suggested_name === 'Alya Rahma', 'Google name is suggested')
assert(freshA.workspace === null, 'new user has no workspace before onboarding')

await expectFailure(
  () => callAs(null, 'get_my_state'),
  'AUTH_REQUIRED',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', ['']),
  'wajib diisi',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', ['Alya']),
  'minimal dua kata',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', ['Alya 123']),
  'minimal dua kata',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', ['Alya_Rahma']),
  'minimal dua kata',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', ['Alya <script>']),
  'minimal dua kata',
)
await expectFailure(
  () => callAs(USER_A, 'complete_onboarding', [
    'Nama Yang Sangat Panjang Sekali Sampai Melebihi Batas Enam Puluh Huruf',
  ]),
  '2 sampai 60 huruf',
)

const onboardedA = await callAs<{
  profile: { display_name: string; onboarding_completed: boolean }
  workspace: any
}>(USER_A, 'complete_onboarding', ['  Alya   Rahma '])
assert(onboardedA.profile.display_name === 'Alya Rahma', 'name is trimmed and normalised')
assert(onboardedA.profile.onboarding_completed === true, 'onboarding completes')
assert(onboardedA.workspace.sections.length === 4, 'starter framework has four sections')
assert(onboardedA.workspace.progress.total_required === 9, 'starter framework has nine items')
assert(onboardedA.workspace.progress.overall === 0, 'empty workspace starts at zero percent')
assert(
  onboardedA.workspace.next_action.title === 'Mulai dengan research question.',
  'first next action points at the first item',
)
assert(
  onboardedA.workspace.next_action.href.startsWith('#/my-ia/kerangka/'),
  'next action deep-links to its section',
)
assert(onboardedA.workspace.events.length === 1, 'workspace creation is logged')

// Calling onboarding again does not create a second workspace or duplicate items.
const repeatOnboarding = await callAs<{ workspace: any }>(
  USER_A,
  'complete_onboarding',
  ['Alya Rahma'],
)
assert(repeatOnboarding.workspace.id === onboardedA.workspace.id, 'onboarding is idempotent')
assert(repeatOnboarding.workspace.sections.length === 4, 'repeat onboarding keeps sections')
assert(repeatOnboarding.workspace.progress.total_required === 9, 'repeat onboarding keeps items')

// Framework edits and progress ------------------------------------------------

const workspaceA = onboardedA.workspace
const researchItem = workspaceA.sections[0].items[0]
assert(researchItem.item_key === 'research_question', 'research question key exists')

await expectFailure(
  () =>
    callAs(USER_A, 'update_item', [
      researchItem.id,
      '   ',
      'done',
    ]),
  'Isi bagian ini',
)

const inProgress = await callAs<{ workspace: any }>(USER_A, 'update_item', [
  researchItem.id,
  'Bagaimana penggunaan media sosial memengaruhi persepsi diri remaja?',
  'in_progress',
])
assert(
  inProgress.workspace.next_action.title === 'Lanjutkan research question.',
  'in-progress item becomes the next action',
)
assert(inProgress.workspace.research_question.startsWith('Bagaimana'), 'research question is exposed')

const doneItem = await callAs<{ workspace: any }>(USER_A, 'update_item', [
  researchItem.id,
  'Bagaimana penggunaan media sosial memengaruhi persepsi diri remaja?',
  'done',
])
assert(doneItem.workspace.progress.completed_required === 1, 'finished item is counted')
assert(doneItem.workspace.progress.framework_percent === 11, 'framework percent is rounded')
assert(doneItem.workspace.progress.overall === 8, 'overall percent uses the 70/30 split')
assert(doneItem.workspace.sections[0].items[0].status === 'done', 'item status is stored')
const eventCountAfterDone = doneItem.workspace.events.length

const sameEdit = await callAs<{ workspace: any }>(USER_A, 'update_item', [
  researchItem.id,
  'Bagaimana penggunaan media sosial memengaruhi persepsi diri remaja?',
  'done',
])
assert(sameEdit.workspace.events.length === eventCountAfterDone, 'no event for a no-op save')

// Sources --------------------------------------------------------------------

await expectFailure(
  () => callAs(USER_A, 'add_source', ['', '', null, 'book', 'to_read']),
  'Judul sumber wajib diisi',
)
await expectFailure(
  () => callAs(USER_A, 'add_source', ['Buku', '', 99, 'book', 'to_read']),
  'Tahun harus',
)
await expectFailure(
  () => callAs(USER_A, 'add_source', ['Buku', '', 2020, 'film', 'to_read']),
  'Jenis sumber tidak dikenal',
)

const withSource = await callAs<{ workspace: any }>(USER_A, 'add_source', [
  'A Theory of Social Comparison Processes',
  'Leon Festinger',
  1954,
  'journal',
  'to_read',
])
assert(withSource.workspace.sources.length === 1, 'source is saved')
const sourceId = withSource.workspace.sources[0].id

const readingSource = await callAs<{ workspace: any }>(USER_A, 'set_source_status', [
  sourceId,
  'read',
])
assert(readingSource.workspace.progress.sources_read === 1, 'read source is counted')
assert(readingSource.workspace.progress.sources_percent === 20, 'one of five sources is 20 percent')
assert(
  readingSource.workspace.progress.overall === 14,
  'overall progress mixes framework and sources',
)

for (let index = 0; index < 5; index += 1) {
  const added = await callAs<{ workspace: any }>(USER_A, 'add_source', [
    `Sumber tambahan ${index + 1}`,
    '',
    null,
    'web',
    'read',
  ])
  assert(added.workspace.sources.length === 2 + index, 'extra source is added')
}
const capped = await callAs<{ workspace: any }>(USER_A, 'get_my_state')
assert(capped.workspace.progress.sources_read === 6, 'read count keeps counting above target')
assert(capped.workspace.progress.sources_percent === 100, 'source percent stops at 100')
assert(capped.workspace.progress.overall === 38, 'overall progress is capped through sources')

// Milestones -----------------------------------------------------------------

const withMilestone = await callAs<{ workspace: any }>(USER_A, 'add_milestone', [
  'Draf pertama',
  '2027-01-02',
])
assert(withMilestone.workspace.milestones.length === 1, 'milestone is saved')
assert(withMilestone.workspace.nearest_deadline.title === 'Draf pertama', 'deadline is exposed')
const milestoneId = withMilestone.workspace.milestones[0].id

const doneMilestone = await callAs<{ workspace: any }>(USER_A, 'set_milestone_done', [
  milestoneId,
  true,
])
assert(doneMilestone.workspace.milestones[0].status === 'done', 'milestone is completed')
assert(doneMilestone.workspace.milestones[0].completed_at !== null, 'completion time is stored')
assert(doneMilestone.workspace.nearest_deadline === null, 'done milestones leave the deadline slot')

const reopened = await callAs<{ workspace: any }>(USER_A, 'set_milestone_done', [
  milestoneId,
  false,
])
assert(reopened.workspace.milestones[0].status === 'pending', 'milestone can be reopened')
assert(reopened.workspace.milestones[0].completed_at === null, 'reopening clears completion time')

const undated = await callAs<{ workspace: any }>(USER_A, 'add_milestone', [
  'Review sumber',
  null,
])
assert(undated.workspace.milestones.length === 2, 'milestone without a date is allowed')
assert(
  undated.workspace.milestones[0].id === milestoneId,
  'dated pending milestone sorts before undated milestone',
)

// Another account cannot touch this data -------------------------------------

const freshB = await callAs(USER_B, 'complete_onboarding', ['Budi Santoso'])
assert(freshB.workspace.id !== workspaceA.id, 'each account gets its own workspace')
assert(freshB.workspace.progress.overall === 0, 'second account starts empty')
assert(freshB.workspace.research_question === '', 'second account sees no first-account content')

await expectFailure(
  () => callAs(USER_B, 'update_item', [researchItem.id, 'Diubah B', 'done']),
  'tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'set_source_status', [sourceId, 'to_read']),
  'tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'delete_source', [sourceId]),
  'tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'set_milestone_done', [milestoneId, true]),
  'tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'delete_milestone', [milestoneId]),
  'tidak ditemukan',
)

const afterAttacks = await callAs<{ workspace: any }>(USER_A, 'get_my_state')
assert(
  afterAttacks.workspace.sections[0].items[0].content.startsWith('Bagaimana'),
  'first account content is unchanged after cross-account attempts',
)
assert(afterAttacks.workspace.sources.length === 6, 'first account sources are unchanged')
assert(afterAttacks.workspace.milestones.length === 2, 'first account milestones are unchanged')

// Sharing and advisor toggles -------------------------------------------------

const toggleDefaults = await callAs<{ profile: any }>(USER_A, 'get_my_state')
assert(toggleDefaults.profile.share_progress === false, 'progress sharing is off by default')
assert(toggleDefaults.profile.is_advisor === false, 'advisor opt-in is off by default')

const sharing = await callAs<{ profile: any }>(USER_A, 'set_share_progress', [true])
assert(sharing.profile.share_progress === true, 'sharing toggle turns on')
const sharedBoard = await callAs<any[]>(USER_A, 'get_leaderboard')
assert(
  sharedBoard.some((row) => row.display_name === 'Alya Rahma'),
  'shared profile appears on the leaderboard',
)
assert(
  !sharedBoard.some((row) => row.display_name === 'Budi Santoso'),
  'profile with sharing off stays hidden',
)

const unshared = await callAs<{ profile: any }>(USER_A, 'set_share_progress', [false])
assert(unshared.profile.share_progress === false, 'sharing toggle turns off')
const emptyBoard = await callAs<any[]>(USER_A, 'get_leaderboard')
assert(emptyBoard.length === 0, 'profile leaves the leaderboard when sharing is off')

// Only allowlisted accounts may turn advisor on; Alya is selected beforehand.
await db.exec('reset role')
await db.exec("insert into private.advisor_allowlist (email) values ('alya@contoh.test')")

const advisorOn = await callAs<{ profile: any }>(USER_A, 'set_advisor_opt_in', [
  true,
  '  Siap bantu RQ  ',
  'History',
])
assert(advisorOn.profile.is_advisor === true, 'advisor toggle turns on')
assert(advisorOn.profile.advisor_bio === 'Siap bantu RQ', 'advisor bio is trimmed')
const advisorList = await callAs<any[]>(USER_B, 'get_advisors')
assert(
  advisorList.some((a) => a.display_name === 'Alya Rahma' && a.bio === 'Siap bantu RQ'),
  'advisor appears in the advisor list with the bio',
)

await expectFailure(
  () => callAs(USER_A, 'set_advisor_opt_in', [true, 'x'.repeat(301), 'History']),
  '300',
)

const advisorOff = await callAs<{ profile: any }>(USER_A, 'set_advisor_opt_in', [
  false,
  'Siap bantu RQ',
  '',
])
assert(advisorOff.profile.is_advisor === false, 'advisor toggle turns off')
assert(advisorOff.profile.advisor_bio === '', 'turning advisor off clears the bio')
const emptyAdvisors = await callAs<any[]>(USER_B, 'get_advisors')
assert(
  emptyAdvisors.length === 1 && emptyAdvisors[0].display_name === 'Alya Rahma',
  'allowlisted advisor stays listed after opt-out (auto-active)',
)

// Direct table access and anonymous calls are denied -------------------------

await db.exec('set role authenticated')
await expectFailure(
  () => db.query('select * from private.workspaces'),
  'permission denied',
)
await db.exec('set role anon')
await expectFailure(
  () => db.query('select public.get_my_state()'),
  'permission denied',
)
await db.exec('reset role')

// Deletes --------------------------------------------------------------------

const afterSourceDelete = await callAs<{ workspace: any }>(USER_A, 'delete_source', [sourceId])
assert(afterSourceDelete.workspace.sources.length === 5, 'source is deleted')
const afterMilestoneDelete = await callAs<{ workspace: any }>(
  USER_A,
  'delete_milestone',
  [milestoneId],
)
assert(afterMilestoneDelete.workspace.milestones.length === 1, 'milestone is deleted')

// Next action moves on after all framework items are done --------------------

const allItems = afterMilestoneDelete.workspace.sections.flatMap((section: any) => section.items)
for (const item of allItems) {
  if (item.status !== 'done') {
    await callAs(USER_A, 'update_item', [item.id, `Isi untuk ${item.title}`, 'done'])
  }
}
const allDone = await callAs<{ workspace: any }>(USER_A, 'get_my_state')
assert(allDone.workspace.progress.framework_percent === 100, 'all framework items give 100 percent')
assert(allDone.workspace.next_action.kind === 'milestone', 'pending milestone is the next action')
assert(allDone.workspace.stage === 'Semua bagian selesai', 'stage updates when framework is complete')

await callAs(USER_A, 'set_milestone_done', [
  afterMilestoneDelete.workspace.milestones[0].id,
  true,
])
const allComplete = await callAs<{ workspace: any }>(USER_A, 'get_my_state')
assert(allComplete.workspace.next_action.kind === 'review', 'empty milestone list leads to review')

// Advisor scope and comments --------------------------------------------------

// Students pick exactly 4 subjects: at least one from each of Groups 3, 4, 5.
await expectFailure(
  () => callAs(USER_A, 'set_subjects', [['History', 'Biology', 'Math AA']]),
  'tepat 4',
)
await expectFailure(
  () => callAs(USER_A, 'set_subjects', [['History', 'History', 'Biology', 'Math AA']]),
  'tidak boleh sama',
)
await expectFailure(
  () => callAs(USER_A, 'set_subjects', [['History', 'Biology', 'Chemistry', 'Alchemy']]),
  'tidak dikenal',
)
await expectFailure(
  () => callAs(USER_A, 'set_subjects', [['History', 'Biology', 'Chemistry', 'Computer Science']]),
  'Group 5',
)
const withSubject = await callAs<{ workspace: any }>(USER_A, 'set_subjects', [
  ['History', 'Biology', 'Chemistry', 'Math AA'],
])
assert(withSubject.workspace.subjects.length === 4, 'student saves four subjects')
assert(withSubject.workspace.subjects.includes('History'), 'saved subjects include History')

// Budi is not selected yet, so he stays a normal student.
await expectFailure(
  () => callAs(USER_B, 'set_advisor_opt_in', [true, 'Siap review', 'History']),
  'terpilih',
)

// Selecting Budi by email unlocks the advisor toggle for him.
await db.exec('reset role')
await db.exec("insert into private.advisor_allowlist (email) values ('budi@contoh.test')")

await expectFailure(
  () => callAs(USER_B, 'set_advisor_opt_in', [true, 'Siap review', '   ']),
  'Subject advisor wajib',
)

const advisorB = await callAs<{ profile: any }>(USER_B, 'set_advisor_opt_in', [
  true,
  'Siap review',
  'History',
])
assert(advisorB.profile.is_advisor === true, 'advisor is enabled with a subject')
assert(advisorB.profile.advisor_subject === 'History', 'advisor subject is exposed')

const students = await callAs<any[]>(USER_B, 'get_advisor_students')
assert(students.length === 1, 'advisor sees one student of their subject')
assert(students[0].user_id === USER_A, 'advisor sees the matching student')
assert(students[0].open_comments === 0, 'student starts with no open comments')

await expectFailure(
  () => callAs(USER_D, 'get_advisor_students'),
  'terpilih',
)

const studentView = await callAs<any>(USER_B, 'get_student_workspace', [USER_A])
assert(studentView.profile.display_name === 'Alya Rahma', 'advisor opens the student profile')
assert(studentView.workspace.sections.length === 4, 'advisor sees the student framework')
assert(Array.isArray(studentView.comments), 'comments travel with the student view')

await expectFailure(
  () => callAs(USER_B, 'get_student_workspace', [USER_B]),
  'Siswa tidak ditemukan',
)

const commentItemId = allDone.workspace.sections[0].items[0].id
await expectFailure(
  () => callAs(USER_D, 'add_item_comment', [commentItemId, 'Halo']),
  'Hanya advisor',
)
await expectFailure(
  () => callAs(USER_B, 'update_item', [commentItemId, 'Diubah advisor', 'done']),
  'tidak ditemukan',
)

const commented = await callAs<any[]>(USER_B, 'add_item_comment', [
  commentItemId,
  '  Perkuat RQ dengan variabel.  ',
])
assert(commented.length === 1, 'advisor comment is saved')
assert(commented[0].body === 'Perkuat RQ dengan variabel.', 'comment body is trimmed')
assert(commented[0].resolved === false, 'new comment is unresolved')

const myComments = await callAs<any[]>(USER_A, 'get_my_comments')
assert(myComments.length === 1, 'student sees advisor comments')
assert(myComments[0].author_name === 'Budi Santoso', 'comment shows the advisor name')

const studentsAfterComment = await callAs<any[]>(USER_B, 'get_advisor_students')
assert(studentsAfterComment[0].open_comments === 1, 'open comment count is tracked')

await expectFailure(
  () => callAs(USER_D, 'set_comment_resolved', [commented[0].id, true]),
  'Hanya advisor',
)

const resolved = await callAs<any[]>(USER_B, 'set_comment_resolved', [commented[0].id, true])
assert(resolved[0].resolved === true, 'advisor can resolve a comment')
const afterResolve = await callAs<any[]>(USER_A, 'get_my_comments')
assert(afterResolve[0].resolved === true, 'student sees the resolved state')

await callAs(USER_B, 'set_advisor_opt_in', [true, 'Siap review', 'Physics'])
await expectFailure(
  () => callAs(USER_B, 'get_student_workspace', [USER_A]),
  'Siswa tidak ditemukan',
)

// Removing a selection revokes advisor access immediately.
await db.exec('reset role')
await db.exec("delete from private.advisor_allowlist where email = 'budi@contoh.test'")

await expectFailure(
  () => callAs(USER_B, 'get_advisor_students'),
  'terpilih',
)
await expectFailure(
  () => callAs(USER_B, 'set_advisor_opt_in', [true, 'Siap review', 'History']),
  'terpilih',
)

const revokedOff = await callAs<{ profile: any }>(USER_B, 'set_advisor_opt_in', [
  false,
  '',
  '',
])
assert(revokedOff.profile.is_advisor === false, 'unselected account can still turn advisor off')

await callAs(USER_A, 'set_share_progress', [true])
const boardNow = await callAs<any[]>(USER_A, 'get_leaderboard')
const mine = boardNow.find((r) => r.display_name === 'Alya Rahma')
assert(
  mine && mine.subjects.includes('History') && mine.subjects.includes('Math AA'),
  'leaderboard exposes the chosen subjects',
)

// Advisor ranking: students helped drives the order.
await callAs(USER_A, 'set_advisor_opt_in', [true, 'Siap bantu RQ', 'History'])
await callAs(USER_B, 'request_advisor', [USER_A, 'Minta feedback untuk RQ saya.'])
const bRequests = await callAs<any[]>(USER_B, 'get_my_advisor_requests')
const pendingForA = bRequests.find(
  (r) => r.advisor_id === USER_A && r.status === 'pending',
)
assert(!!pendingForA, 'request to advisor A is pending')

await callAs(USER_B, 'request_advisor', [
  USER_A,
  'Saya ingin dibimbing untuk topik ini.',
  'Media sosial dan identitas remaja',
])
const bRequestsTopic = await callAs<any[]>(USER_B, 'get_my_advisor_requests')
assert(
  bRequestsTopic.some((r) => r.topic === 'Media sosial dan identitas remaja'),
  'my requests expose the application topic',
)
const inboxA = await callAs<any[]>(USER_A, 'get_advisor_inbox')
assert(
  inboxA.some((r) => r.topic === 'Media sosial dan identitas remaja'),
  'advisor inbox exposes the application topic',
)
await callAs(USER_A, 'respond_advisor_request', [pendingForA.id, 'accepted'])

const topAdvisors = await callAs<any[]>(USER_A, 'get_top_advisors', [null])
const advisorA = topAdvisors.find((r) => r.display_name === 'Alya Rahma')
assert(advisorA && advisorA.students_helped >= 1, 'top advisors count helped students')
assert(
  topAdvisors.every(
    (r, i) => i === 0 || topAdvisors[i - 1].students_helped >= r.students_helped,
  ),
  'top advisors are sorted by helped students',
)
const physicsAdvisors = await callAs<any[]>(USER_A, 'get_top_advisors', ['Physics'])
assert(
  !physicsAdvisors.some((r) => r.display_name === 'Alya Rahma'),
  'advisor subject filter excludes other subjects',
)

// Activity ranking: recent progress events drive the order.
await callAs(USER_B, 'set_share_progress', [true])
const activeUsers = await callAs<any[]>(USER_A, 'get_active_users', [null])
assert(
  activeUsers.every(
    (r, i) => i === 0 || activeUsers[i - 1].active_events_30d >= r.active_events_30d,
  ),
  'active users are sorted by recent events',
)
const activeHistory = await callAs<any[]>(USER_A, 'get_active_users', ['History'])
assert(
  activeHistory.some((r) => r.display_name === 'Alya Rahma'),
  'active filter includes matching subject',
)
const activePhysics = await callAs<any[]>(USER_A, 'get_active_users', ['Physics'])
assert(
  !activePhysics.some((r) => r.display_name === 'Alya Rahma'),
  'active filter excludes non-matching subject',
)

// Eligibility is what the UI uses to tell selected accounts apart from students.
const eligibilityA = await callAs<any>(USER_A, 'get_my_advisor_eligibility')
assert(eligibilityA.allowlisted === true, 'selected advisor reports allowlisted')
assert(eligibilityA.is_advisor === true, 'active advisor reports is_advisor')

const eligibilityB = await callAs<any>(USER_B, 'get_my_advisor_eligibility')
assert(eligibilityB.allowlisted === false, 'unselected account reports not allowlisted')
assert(eligibilityB.is_advisor === false, 'inactive account reports not advisor')

const activity = await callAs<any[]>(USER_A, 'get_activity_7d')
assert(activity.length === 7, 'activity series covers seven days')
assert(
  activity.every((d) => typeof d.date === 'string' && typeof d.count === 'number'),
  'activity rows carry date and count',
)
assert(
  activity.reduce((sum, d) => sum + d.count, 0) > 0,
  'activity counts todays work',
)

// Advisor platform v2: superadmin, auto-activation, presence, consultations,
// showcase publishing.

// Superadmin is recognised purely by the verified Google email.
await callAs(USER_C, 'complete_onboarding', ['Super Admin'])
const superState = await callAs<{ profile: any }>(USER_C, 'get_my_state')
assert(superState.profile.is_superadmin === true, 'superadmin email flags the account')
const plainState = await callAs<{ profile: any }>(USER_B, 'get_my_state')
assert(plainState.profile.is_superadmin === false, 'normal account is not superadmin')

const superStudents = await callAs<any[]>(USER_C, 'get_advisor_students')
assert(
  superStudents.some((s) => s.user_id === USER_A),
  'superadmin lists students from every subject',
)
const superView = await callAs<any>(USER_C, 'get_student_workspace', [USER_A])
assert(superView.workspace.sections.length === 4, 'superadmin opens any student workspace')

// Auto-activation: an allowlisted account becomes advisor on state load,
// with no opt-in call.
await callAs(USER_D, 'complete_onboarding', ['Dewi Lestari'])
await db.exec('reset role')
await db.exec(
  "insert into private.advisor_allowlist (email) values ('dewi@contoh.test')",
)
const autoState = await callAs<{ profile: any }>(USER_D, 'get_my_state')
assert(autoState.profile.is_advisor === true, 'allowlisted account auto-activates as advisor')

// Presence heartbeat stamps last_seen_at and flips the online flag.
await callAs(USER_A, 'touch_presence')
const touchedA = await callAs<{ profile: any }>(USER_A, 'get_my_state')
assert(!!touchedA.profile.last_seen_at, 'touch_presence stamps last_seen_at')
const directory = await callAs<any[]>(USER_B, 'get_advisors')
const alyaCard = directory.find((a) => a.display_name === 'Alya Rahma')
assert(!!alyaCard, 'advisor directory includes Alya')
assert(alyaCard.online === true, 'fresh heartbeat reads online')

// Consultation: student opens a subject thread, any advisor of that subject
// can see and reply, student can close it.
await db.exec('reset role')
await db.exec(
  "insert into private.advisor_allowlist (email) values ('budi@contoh.test') on conflict do nothing",
)
await callAs(USER_B, 'set_advisor_opt_in', [true, 'Siap review', 'History'])
await callAs(USER_B, 'set_subjects', [
  ['History', 'Biology', 'Chemistry', 'Math AA'],
])

const consultation = await callAs<any>(USER_A, 'create_consultation', [
  'History',
  'Bimbingan RQ',
  'RQ saya masih terlalu luas, bagaimana mempersempitnya?',
])
assert(consultation.status === 'open', 'consultation starts open')
assert(consultation.subject === 'History', 'consultation carries its subject')

const advisorInbox = await callAs<any[]>(USER_B, 'list_advisor_consultations')
assert(
  advisorInbox.some((c) => c.id === consultation.id),
  'subject advisor sees the consultation',
)
await expectFailure(
  () => callAs(USER_D, 'get_consultation', [consultation.id]),
  'tidak ditemukan',
)

const answered = await callAs<any>(USER_B, 'reply_consultation', [
  consultation.id,
  'Batasi variabel X dan konteksnya.',
])
assert(answered.status === 'answered', 'advisor reply marks the consultation answered')
assert(answered.replies.length === 1, 'consultation thread carries the reply')

const closed = await callAs<any>(USER_A, 'close_consultation', [consultation.id])
assert(closed.status === 'closed', 'student can close the consultation')
await expectFailure(
  () => callAs(USER_B, 'reply_consultation', [consultation.id, 'Masih bisa?']),
  'ditutup',
)

// Showcase slots: a file + RQ title are required to publish; students read
// published slots, superadmin reads even unpublished ones.
await expectFailure(
  () => callAs(USER_A, 'get_advisor_showcase', [USER_B, 'History', 'utama']),
  'belum ditampilkan',
)
await callAs(USER_B, 'register_showcase_file', [
  'History',
  'utama',
  'drafting-history-utama.pdf',
  204800,
])
await callAs(USER_B, 'save_showcase_summary', [
  'History',
  'utama',
  'RQ Utama History',
  'Intro singkat',
  'Teori tema',
  'f = ma',
  'Alat dan metode',
  'Sumber A',
  'Appendix rencana',
])
await callAs(USER_B, 'set_showcase_published', ['History', 'utama', true])
const showcase = await callAs<any>(USER_A, 'get_advisor_showcase', [
  USER_B,
  'History',
  'utama',
])
assert(showcase.workspace.sections.length === 4, 'published showcase exposes the IA sections')
assert(
  showcase.showcase.rq_title === 'RQ Utama History',
  'showcase summary travels with the slot',
)
await callAs(USER_B, 'save_showcase_summary', [
  'History',
  'backup1',
  'RQ Cadangan History',
  '',
  '',
  '',
  '',
  '',
  '',
])
await expectFailure(
  () => callAs(USER_B, 'set_showcase_published', ['History', 'backup1', true]),
  'Unggah PDF',
)
await callAs(USER_B, 'set_showcase_published', ['History', 'utama', false])
await expectFailure(
  () => callAs(USER_A, 'get_advisor_showcase', [USER_B, 'History', 'utama']),
  'belum ditampilkan',
)
const superShowcase = await callAs<any>(USER_C, 'get_advisor_showcase', [
  USER_B,
  'History',
  'utama',
])
assert(
  superShowcase.workspace.sections.length === 4,
  'superadmin reads a showcase even while unpublished',
)

// Era configuration: everyone reads it, only superadmin sets it.
const era0 = await callAs<any>(USER_A, 'get_app_era')
assert(era0.era === 'drafting', 'default era is drafting')
await expectFailure(
  () => callAs(USER_B, 'set_app_era', ['supervisor', '2026-09-01']),
  'superadmin',
)
const era1 = await callAs<any>(USER_C, 'set_app_era', [
  'supervisor',
  '2026-09-01',
])
assert(era1.era === 'supervisor', 'superadmin switches the global era')
await callAs(USER_C, 'set_app_era', ['drafting', '2026-07-02'])

// Superadmin profile management: list everyone, assign advisor subjects.
await expectFailure(
  () => callAs(USER_A, 'list_profiles_admin'),
  'superadmin',
)
const profilesAdmin = await callAs<any[]>(USER_C, 'list_profiles_admin')
assert(
  profilesAdmin.some((p) => p.display_name === 'Dewi Lestari'),
  'superadmin lists every profile',
)
await callAs(USER_C, 'set_advisor_subjects_admin', [
  USER_D,
  ['History', 'Physics'],
])
const profilesAfter = await callAs<any[]>(USER_C, 'list_profiles_admin')
const dewi = profilesAfter.find((p) => p.display_name === 'Dewi Lestari')
assert(
  dewi.subjects.includes('History') && dewi.subjects.includes('Physics'),
  'superadmin assigns multiple advisor subjects',
)

// AI Assistant: conversations, history and quota are scoped to the signed-in user.
assert(
  (await callAs<any[]>(USER_A, 'list_ai_conversations')).length === 0,
  'new user starts with no AI conversations',
)
assert((await callAs<number>(USER_A, 'get_ai_usage_today')) === 0, 'AI usage starts at zero')
const aiUsageZero = await callAs<Record<string, number>>(USER_A, 'get_ai_usage_by_tier')
assert(
  aiUsageZero.total === 0 &&
    aiUsageZero.breeze === 0 &&
    aiUsageZero.gale === 0 &&
    aiUsageZero.tempest === 0,
  'tier usage starts at zero for every tier',
)
await expectFailure(
  () => callAs(USER_A, 'record_ai_exchange', ['', 'balasan']),
  'Pesan harus 1 sampai 2000 karakter',
)
const aiFirst = await callAs<{ conversation_id: string; title: string }>(
  USER_A,
  'record_ai_exchange',
  ['Apa itu RQ?', 'Research Question adalah pertanyaan riset.'],
)
assert(typeof aiFirst.conversation_id === 'string', 'first AI exchange creates a conversation')
assert(aiFirst.title === 'Apa itu RQ?', 'conversation title starts from the first message')
const aiHistory = await callAs<any[]>(USER_A, 'get_ai_messages', [aiFirst.conversation_id, 10])
assert(aiHistory.length === 2, 'AI exchange stores user and assistant messages')
assert(
  aiHistory[0].role === 'user' && aiHistory[1].role === 'assistant',
  'AI history is ordered oldest to newest',
)
assert((await callAs<number>(USER_A, 'get_ai_usage_today')) === 1, 'AI usage counts user messages only')
const aiList = await callAs<any[]>(USER_A, 'list_ai_conversations')
assert(aiList.length === 1 && aiList[0].message_count === 2, 'conversation list reports message counts')
assert(
  (await callAs<any[]>(USER_B, 'list_ai_conversations')).length === 0,
  'AI conversations are private to their owner',
)
assert((await callAs<number>(USER_B, 'get_ai_usage_today')) === 0, 'AI quota is per user')
await expectFailure(
  () => callAs(USER_B, 'get_ai_messages', [aiFirst.conversation_id, 10]),
  'Percakapan tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'rename_ai_conversation', [aiFirst.conversation_id, 'Ambil alih']),
  'Percakapan tidak ditemukan',
)
await expectFailure(
  () => callAs(USER_B, 'delete_ai_conversation', [aiFirst.conversation_id]),
  'Percakapan tidak ditemukan',
)

const aiFollowUp = await callAs<{ conversation_id: string }>(USER_A, 'record_ai_exchange', [
  'Lanjut',
  'Baik.',
  'gale',
  'gemini-3.5-flash-lite',
  'google',
  aiFirst.conversation_id,
])
assert(aiFollowUp.conversation_id === aiFirst.conversation_id, 'follow-ups stay in the same conversation')
assert(
  (await callAs<any[]>(USER_A, 'get_ai_messages', [aiFirst.conversation_id, 10])).length === 4,
  'follow-ups append to the chosen conversation',
)
assert((await callAs<number>(USER_A, 'get_ai_usage_today')) === 2, 'AI usage counts every user message')
const aiUsageGale = await callAs<Record<string, number>>(USER_A, 'get_ai_usage_by_tier')
assert(
  aiUsageGale.total === 2 && aiUsageGale.gale === 1 && aiUsageGale.tempest === 0,
  'tier usage attributes only tiered messages to their tier',
)
const renamed = await callAs<{ title: string }>(USER_A, 'rename_ai_conversation', [
  aiFirst.conversation_id,
  '  Riset   saya  ',
])
assert(renamed.title === 'Riset saya', 'renaming trims and collapses whitespace')
await expectFailure(
  () => callAs(USER_A, 'rename_ai_conversation', [aiFirst.conversation_id, '   ']),
  'Judul percakapan harus 1 sampai 120 karakter',
)

const aiSecond = await callAs<{ conversation_id: string }>(USER_A, 'record_ai_exchange', [
  'Pertanyaan lain',
  'Jawaban lain.',
])
assert(
  aiSecond.conversation_id !== aiFirst.conversation_id,
  'a new message without a conversation starts a new chat',
)
const aiListTwo = await callAs<any[]>(USER_A, 'list_ai_conversations')
assert(
  aiListTwo.length === 2 && aiListTwo[0].id === aiSecond.conversation_id,
  'conversations are ordered by latest activity',
)
assert(
  (await callAs<any[]>(USER_A, 'get_ai_messages', [aiSecond.conversation_id, 10])).length === 2,
  'history is scoped to the chosen conversation',
)
assert(
  (await callAs<boolean>(USER_A, 'delete_ai_conversation', [aiFirst.conversation_id])) === true,
  'delete removes one conversation',
)
await expectFailure(
  () => callAs(USER_A, 'get_ai_messages', [aiFirst.conversation_id, 10]),
  'Percakapan tidak ditemukan',
)
assert(
  (await callAs<any[]>(USER_A, 'list_ai_conversations'))[0].id === aiSecond.conversation_id,
  'other conversations survive delete',
)

await expectFailure(
  () => callAs(USER_A, 'record_ai_exchange', ['Halo', 'Hai', 'tsunami']),
  'Tingkat AI tidak dikenal',
)
await expectFailure(
  () => callAs(USER_A, 'record_ai_exchange', ['Halo', 'Hai', 'gale', 'model', 'openai']),
  'Provider AI tidak dikenal',
)
await callAs(USER_A, 'record_ai_exchange', [
  'Halo',
  'Hai',
  'tempest',
  '@cf/openai/gpt-oss-120b',
  'cloudflare',
  aiSecond.conversation_id,
])
const aiTiered = await callAs<any[]>(USER_A, 'get_ai_messages', [aiSecond.conversation_id, 10])
assert(
  aiTiered.length === 4 &&
    aiTiered[2].tier === 'tempest' &&
    aiTiered[2].provider === 'cloudflare' &&
    aiTiered[2].model === '@cf/openai/gpt-oss-120b',
  'AI exchange stores tier, model, and provider',
)
const aiUsageTiered = await callAs<Record<string, number>>(USER_A, 'get_ai_usage_by_tier')
assert(
  aiUsageTiered.total === 2 &&
    aiUsageTiered.breeze === 0 &&
    aiUsageTiered.gale === 0 &&
    aiUsageTiered.tempest === 1,
  'tier usage counts Tempest separately after the Gale conversation is deleted',
)
assert(
  (await callAs<Record<string, number>>(USER_B, 'get_ai_usage_by_tier')).total === 0,
  'tier usage is scoped to its owner',
)
const aiCleared = await callAs<number>(USER_A, 'clear_ai_messages')
assert(aiCleared === 4, 'clearing AI history deletes only own messages')
assert(
  (await callAs<any[]>(USER_A, 'list_ai_conversations')).length === 0,
  'clearing AI history removes all conversations',
)
assert((await callAs<number>(USER_A, 'get_ai_usage_today')) === 0, 'clearing AI history resets quota')
const aiUsageCleared = await callAs<Record<string, number>>(USER_A, 'get_ai_usage_by_tier')
assert(
  aiUsageCleared.total === 0 && aiUsageCleared.tempest === 0,
  'clearing AI history resets tier usage',
)

await db.close()
console.log(`Database checks passed: ${passed} assertions`)
