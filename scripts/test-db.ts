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

const db = new PGlite()
const USER_A = '11111111-1111-4111-8111-111111111111'
const USER_B = '22222222-2222-4222-8222-222222222222'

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
    ('${USER_B}', 'budi@contoh.test', '{"full_name":"Budi Santoso"}');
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
assert(emptyAdvisors.length === 0, 'opted-out advisor leaves the list')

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
  () => callAs(USER_A, 'get_advisor_students'),
  'Hanya advisor',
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
  () => callAs(USER_A, 'add_item_comment', [commentItemId, 'Halo']),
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
  () => callAs(USER_A, 'set_comment_resolved', [commented[0].id, true]),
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

await db.close()
console.log(`Database checks passed: ${passed} assertions`)
