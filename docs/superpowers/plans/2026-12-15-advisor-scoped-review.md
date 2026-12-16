# Advisor-Scoped Review Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [x]`) syntax.

**Goal:** Advisor accounts see and comment on the IA of users in the subject they handle, while normal users keep private workspaces and see advisor comments.

**Architecture:** One role flag (`is_advisor`) + one subject string on the profile. Scope is enforced in SQL (`security definer` functions), never in the UI. Comments live in a new table tied to framework items.

**Tech Stack:** Postgres/Supabase, React 19, Vite, TypeScript, PGlite for tests.

**Spec:** inline design approved in conversation 2026-12-15.

## Global Constraints

- Do not edit existing migrations; add `20261215000300_advisor_scope.sql`.
- All new RPCs: revoke from `public, anon`; grant execute to `authenticated` only.
- Advisor can never write to a student's workspace (read + comment only).
- Subject scope checks belong in SQL.
- Indonesian UI copy, matching existing pages.

---

### Task 1: Schema, scope helpers, and RPCs

**Files:**
- Create: `supabase/migrations/20261215000300_advisor_scope.sql`
- Modify: `scripts/test-db.ts` (new migration import + toggle test signature)

**Interfaces:**
- `public.set_subject(p_subject text) returns jsonb`
- `public.set_advisor_opt_in(p_enabled boolean, p_bio text, p_subject text) returns jsonb` (replaces the 2-arg version)
- `public.get_advisor_students() returns jsonb` → `[{user_id, display_name, subject, overall, completed_required, total_required, updated_at, open_comments}]`
- `public.get_student_workspace(p_student_id uuid) returns jsonb` → `AppState & {comments: ItemComment[]}`
- `public.add_item_comment(p_item_id uuid, p_body text) returns jsonb` → all comments of that workspace
- `public.get_my_comments() returns jsonb`
- `public.set_comment_resolved(p_comment_id uuid, p_resolved boolean) returns jsonb`
- `ItemComment = {id, item_id, body, author_name, resolved, created_at}`

- [x] **Step 1: Write failing DB tests** in `scripts/test-db.ts`: subject required to enable advisor; advisor sees only matching-subject students; out-of-scope student workspace rejected; non-advisor cannot comment or resolve; owner sees comments and resolution; advisor cannot edit student data.
- [x] **Step 2: Run** `bun scripts/test-db.ts` → FAIL (migration file missing / wrong signature).
- [x] **Step 3: Write the migration** with the functions above, redefining `private.state_json` to expose `advisor_subject`.
- [x] **Step 4: Run** `bun scripts/test-db.ts` → PASS.
- [x] **Step 5: Rebuild graph** `graphify update .`.

### Task 2: Client plumbing

**Files:**
- Modify: `src/lib/types.ts`, `src/lib/api.ts`, `src/lib/actions.ts`, `src/App.tsx`

**Interfaces:**
- `Profile.advisor_subject: string`
- `types.ts`: `AdvisorStudent`, `ItemComment`, `StudentState`
- `api.ts`: `setSubject`, `setAdvisorOptIn(enabled, bio, subject)`, `getAdvisorStudents`, `getStudentWorkspace`, `addItemComment`, `getMyComments`, `setCommentResolved`
- `Actions`: `setSubject(value): void`, `setAdvisorOptIn(enabled, bio, subject): Promise<void>`

- [x] **Step 1: Add types and API wrappers.**
- [x] **Step 2: Wire `setSubject` action and 3-arg advisor action in `App.tsx`.**
- [x] **Step 3: Run** `bun run build` → PASS (no type errors).

### Task 3: User side — subject picker and comments

**Files:**
- Modify: `src/pages/MyIa.tsx`, `src/style.css`

- [x] **Step 1: Subject form** in the My IA header: labelled `<select required>` with a disabled placeholder, options from `SUBJECT_GROUPS`, explicit "Simpan subject" submit.
- [x] **Step 2: Comments**: load `getMyComments()` once per workspace; under each item show comment body, author, date, and "Selesai" badge for resolved ones.
- [x] **Step 3: Run** `bun run build` → PASS.

### Task 4: Advisor side — students tab, read-only draft, comments

**Files:**
- Create: `src/pages/AdvisorStudents.tsx`
- Modify: `src/pages/Advisor.tsx`, `src/style.css`

- [x] **Step 1: Advisor bio card** gets a required subject select; the existing toggle passes it.
- [x] **Step 2: New "Siswa" tab** (only when `state.profile.is_advisor`): list students, open one, render sections/items read-only, per-item comment form and resolve buttons.
- [x] **Step 3: Run** `bun run build` → PASS.

### Task 5: Verification

- [x] **Step 1:** `bun run build` → exit 0.
- [x] **Step 2:** `bun scripts/test-db.ts` → all assertions pass.
- [ ] **Step 3:** `npx antislop .` on changed files; fix real findings. (blocked: package download of its binary fails)
- [ ] **Step 4:** Browser check with a test advisor + test student (subject match, comment round-trip). (blocked: migration not applied to the hosted Supabase project)

## Review Focus

- Advisor with no subject: must be blocked from listing students (empty or error), never see everyone.
- Comment permission for the item owner: read-only; they cannot create comments.
- Resolving someone else's comment: rejected.
- Subject changed after comments exist: comments stay with the item, visibility follows the new subject.
- Empty/whitespace comment body: rejected at SQL.
