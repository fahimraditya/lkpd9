# Graph Report - LKPD9  (2026-12-17)

## Corpus Check
- 58 files · ~352,800 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .example 1, .glb 1)

## Summary
- 709 nodes · 1678 edges · 26 communities (23 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cfdaf3a0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- check-onboarding.tsx
- Advisor.tsx
- api.ts
- package.json
- test-db.ts
- private.advisor_requests
- compilerOptions
- AdvisorStudents.tsx
- 20261215001200_showcase_era_admin.sql
- vite-env.d.ts
- MyIa.tsx
- icons.tsx
- assert
- private.workspaces
- private.workspaces
- Admin.tsx
- Leaderboard.tsx
- public.delete_milestone
- DotHands.tsx
- lang.tsx
- types.ts
- auth.users
- keep-alive.yml
- public.get_top_advisors
- supabase.ts

## God Nodes (most connected - your core abstractions)
1. `private.workspaces` - 52 edges
2. `private.profiles` - 48 edges
3. `rpc()` - 46 edges
4. `useLang()` - 40 edges
5. `App()` - 36 edges
6. `Advisor()` - 30 edges
7. `private.advisor_requests` - 24 edges
8. `Base()` - 22 edges
9. `AdvisorStudents()` - 22 edges
10. `Leaderboard()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `render()` --calls--> `MyIa()`  [EXTRACTED]
  scripts/check-myia-render.tsx → src/pages/MyIa.tsx
- `Entry` --references--> `StrKey`  [EXTRACTED]
  src/pages/Leaderboard.tsx → src/lib/lang.tsx
- `public.set_advisor_opt_in()` --writes_to--> `private.profiles`  [EXTRACTED]
  supabase/migrations/20261215000300_advisor_scope.sql → supabase/migrations/20261215000000_initial.sql
- `App()` --calls--> `LoginScreen()`  [EXTRACTED]
  src/App.tsx → src/components/LoginScreen.tsx
- `App()` --calls--> `OnboardingScreen()`  [EXTRACTED]
  src/App.tsx → src/components/OnboardingScreen.tsx

## Import Cycles
- None detected.

## Communities (26 total, 3 thin omitted)

### Community 0 - "check-onboarding.tsx"
Cohesion: 0.16
Nodes (15): checks, html, onChangeLine, source, main(), mgmt(), projectRef(), runSql() (+7 more)

### Community 1 - "Advisor.tsx"
Cohesion: 0.13
Nodes (33): closeConsultation(), createConsultation(), getAdvisors(), getConsultation(), getShowcaseView(), listAdvisorShowcases(), listMyConsultations(), listMyShowcases() (+25 more)

### Community 2 - "api.ts"
Cohesion: 0.17
Nodes (26): App(), mutate(), errorMessage(), LoadingScreen(), parseRoute(), RouteState, SetupScreen(), addMilestone() (+18 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (45): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@^2.120.0, devDependencies, @electric-sql/pglite@^0.6.3 (+37 more)

### Community 4 - "test-db.ts"
Cohesion: 0.02
Nodes (85): activeHistory, activePhysics, activeUsers, activity, advisorA, advisorB, advisorInbox, advisorList (+77 more)

### Community 5 - "private.advisor_requests"
Cohesion: 0.10
Nodes (35): private.profiles, advisor_messages_request_idx, advisor_requests_advisor_idx, advisor_requests_mentee_idx, private.advisor_messages, private.advisor_requests, public.get_advisor_inbox(), public.get_advisor_messages() (+27 more)

### Community 6 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 7 - "AdvisorStudents.tsx"
Cohesion: 0.20
Nodes (18): addItemComment(), getAdvisorStudents(), getStudentWorkspace(), listAdvisorConsultations(), replyConsultation(), setCommentResolved(), initials(), AdvisorStudents() (+10 more)

### Community 8 - "20261215001200_showcase_era_admin.sql"
Cohesion: 0.20
Nodes (16): advisor_showcases_subject_idx, private.advisor_showcases, private.app_era, private.showcase_json(), public.clear_showcase_file(), public.get_advisor_showcase(), public.get_advisors(), public.get_app_era() (+8 more)

### Community 11 - "MyIa.tsx"
Cohesion: 0.06
Nodes (51): actions, base, checks, off, on, render(), SUBJECT_ICONS, Props (+43 more)

### Community 12 - "icons.tsx"
Cohesion: 0.05
Nodes (72): gsap, react, CursorTrail(), blob(), onTick(), readTheme(), resize(), EraBanner() (+64 more)

### Community 14 - "private.workspaces"
Cohesion: 0.13
Nodes (26): private.workspaces, public.add_milestone(), public.add_source(), public.set_draft_url(), public.set_research_question(), item_comments_item_idx, item_comments_workspace_idx, private.item_comments (+18 more)

### Community 15 - "private.workspaces"
Cohesion: 0.07
Nodes (20): framework_items_section_idx, framework_items_workspace_idx, framework_sections_workspace_idx, milestones_workspace_idx, private.add_event(), private.framework_items, private.framework_sections, private.milestones (+12 more)

### Community 16 - "Admin.tsx"
Cohesion: 0.21
Nodes (15): ERA_KEYS, getAppEra(), listAllShowcasesAdmin(), listProfilesAdmin(), setAdvisorSubjectsAdmin(), setAppEra(), StrKey, Admin() (+7 more)

### Community 17 - "Leaderboard.tsx"
Cohesion: 0.13
Nodes (25): active, advisors, checks, html, progress, getActiveUsers(), getLeaderboard(), getTopAdvisors() (+17 more)

### Community 18 - "public.delete_milestone"
Cohesion: 0.24
Nodes (8): public.delete_milestone(), public.set_advisor_opt_in(), public.get_active_users(), public.get_my_advisor_eligibility(), private.advisor_covers_any(), public.close_consultation(), public.set_comment_resolved(), public.touch_presence()

### Community 19 - "DotHands.tsx"
Cohesion: 0.24
Nodes (11): clamp01(), DotHands(), drawPose(), handTransform(), readInk(), render(), resize(), LEVELS (+3 more)

### Community 20 - "lang.tsx"
Cohesion: 0.18
Nodes (10): Dict, EN, ID, Lang, LangContext, LangContextValue, LangProvider(), STR (+2 more)

### Community 21 - "types.ts"
Cohesion: 0.14
Nodes (22): ActiveUserRow, ActivityDay, AdminProfile, AdvisorEligibility, AdvisorMessage, AdvisorRequest, AdvisorStudent, AdvisorSummary (+14 more)

### Community 22 - "auth.users"
Cohesion: 0.29
Nodes (8): private.state_json(), private.state_json(), private.state_json(), private.state_json(), public.set_subjects(), private.state_json(), public.create_consultation(), private.state_json()

### Community 23 - "keep-alive.yml"
Cohesion: 0.17
Nodes (11): jobs, ping, name, on, schedule, workflow_dispatch, runs-on, steps (+3 more)

### Community 24 - "public.get_top_advisors"
Cohesion: 0.29
Nodes (5): private.require_advisor(), private.advisor_allowlist, private.advisor_allowlisted(), private.require_advisor(), public.get_top_advisors()

### Community 25 - "supabase.ts"
Cohesion: 0.40
Nodes (4): anonKey, isSupabaseConfigured, supabase, url

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `icons.tsx` to `check-onboarding.tsx`, `Advisor.tsx`, `api.ts`, `package.json`, `AdvisorStudents.tsx`, `MyIa.tsx`, `Admin.tsx`, `Leaderboard.tsx`, `DotHands.tsx`, `lang.tsx`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Should `Advisor.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13277310924369748 - nodes in this community are weakly interconnected._
- **Why does `@electric-sql/pglite` connect `package.json` to `test-db.ts`?**
  _High betweenness centrality (0.103) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.051418439716312055 - nodes in this community are weakly interconnected._
- **Why does `useLang()` connect `MyIa.tsx` to `check-onboarding.tsx`, `Advisor.tsx`, `api.ts`, `AdvisorStudents.tsx`, `icons.tsx`, `Admin.tsx`, `Leaderboard.tsx`, `lang.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `test-db.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.022988505747126436 - nodes in this community are weakly interconnected._
- **Should `private.advisor_requests` be split into smaller, more focused modules?**
  _Cohesion score 0.1048780487804878 - nodes in this community are weakly interconnected._