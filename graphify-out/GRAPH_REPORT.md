# Graph Report - LKPD9  (2026-12-16)

## Corpus Check
- 50 files · ~335,845 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 6 file(s) not represented in the graph (top: (none) 2, .example 1, .glb 1)

## Summary
- 548 nodes · 1236 edges · 26 communities (22 shown, 4 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 24 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- MyIa.tsx
- 20261215000000_initial.sql
- App.tsx
- package.json
- test-db.ts
- 20261215000100_features.sql
- compilerOptions
- public.get_my_advisor_eligibility
- Leaderboard.tsx
- vite-env.d.ts
- check-onboarding.tsx
- Shell.tsx
- assert
- private.workspaces
- private.workspace_json
- AdvisorStudents.tsx
- format.ts
- public.delete_milestone
- icons.tsx
- lang.tsx
- Settings.tsx
- auth.users
- keep-alive.yml
- Dashboard.tsx
- check-myia-render.tsx

## God Nodes (most connected - your core abstractions)
1. `private.workspaces` - 40 edges
2. `useLang()` - 35 edges
3. `App()` - 34 edges
4. `rpc()` - 33 edges
5. `private.profiles` - 27 edges
6. `Base()` - 22 edges
7. `Leaderboard()` - 21 edges
8. `Settings()` - 21 edges
9. `Advisor()` - 20 edges
10. `private.workspace_json()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `render()` --calls--> `MyIa()`  [EXTRACTED]
  scripts/check-myia-render.tsx → src/pages/MyIa.tsx
- `App()` --calls--> `LoginScreen()`  [EXTRACTED]
  src/App.tsx → src/components/LoginScreen.tsx
- `App()` --calls--> `OnboardingScreen()`  [EXTRACTED]
  src/App.tsx → src/components/OnboardingScreen.tsx
- `App()` --calls--> `Shell()`  [EXTRACTED]
  src/App.tsx → src/components/Shell.tsx
- `App()` --calls--> `Dashboard()`  [EXTRACTED]
  src/App.tsx → src/pages/Dashboard.tsx

## Import Cycles
- None detected.

## Communities (26 total, 4 thin omitted)

### Community 0 - "MyIa.tsx"
Cohesion: 0.19
Nodes (15): SubjectPicker(), sectionProgress(), useLang(), parseYear(), ItemEditor(), ItemEditorRow(), Kerangka(), MilestonePanel() (+7 more)

### Community 1 - "20261215000000_initial.sql"
Cohesion: 0.13
Nodes (15): framework_items_section_idx, framework_items_workspace_idx, framework_sections_workspace_idx, private.add_event(), private.framework_items, private.framework_sections, private.progress_events, private.seed_workspace() (+7 more)

### Community 2 - "App.tsx"
Cohesion: 0.07
Nodes (66): @supabase/supabase-js, App(), mutate(), errorMessage(), LoadingScreen(), parseRoute(), RouteState, SetupScreen() (+58 more)

### Community 3 - "package.json"
Cohesion: 0.07
Nodes (32): dependencies, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@^2.120.0, devDependencies, @electric-sql/pglite@^0.6.3, @types/react@^19.3.4, @types/react-dom@^19.3.0 (+24 more)

### Community 4 - "test-db.ts"
Cohesion: 0.03
Nodes (61): activeHistory, activePhysics, activeUsers, activity, advisorA, advisorB, advisorList, advisorOff (+53 more)

### Community 5 - "20261215000100_features.sql"
Cohesion: 0.14
Nodes (21): private.profiles, advisor_messages_request_idx, advisor_requests_advisor_idx, advisor_requests_mentee_idx, private.advisor_messages, private.advisor_requests, public.get_advisor_inbox(), public.get_advisor_messages() (+13 more)

### Community 6 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 8 - "Leaderboard.tsx"
Cohesion: 0.12
Nodes (26): active, advisors, checks, html, progress, getActiveUsers(), getLeaderboard(), getTopAdvisors() (+18 more)

### Community 11 - "check-onboarding.tsx"
Cohesion: 0.21
Nodes (11): checks, html, onChangeLine, source, OnboardingScreen(), submit(), Props, NameResult (+3 more)

### Community 12 - "Shell.tsx"
Cohesion: 0.22
Nodes (12): react, BookIcon(), LogoutIcon(), SlidersIcon(), UsersIcon(), ProfileMenu(), Props, NAV (+4 more)

### Community 14 - "private.workspaces"
Cohesion: 0.21
Nodes (19): private.workspaces, public.add_milestone(), public.add_source(), public.set_draft_url(), public.set_research_question(), item_comments_item_idx, item_comments_workspace_idx, private.item_comments (+11 more)

### Community 15 - "private.workspace_json"
Cohesion: 0.11
Nodes (5): milestones_workspace_idx, private.milestones, private.workspace_json(), public.set_milestone_done(), private.workspace_progress()

### Community 16 - "AdvisorStudents.tsx"
Cohesion: 0.15
Nodes (21): actions, checks, menu, menuCompact, off, on, profile(), state() (+13 more)

### Community 17 - "format.ts"
Cohesion: 0.16
Nodes (14): calendarDate(), daysUntil(), formatCalendarDate(), formatDayMonth(), formatLongDate(), ITEM_STATUS_LABEL, SectionProgress, SOURCE_KIND_LABEL (+6 more)

### Community 18 - "public.delete_milestone"
Cohesion: 0.53
Nodes (3): public.delete_milestone(), public.set_advisor_opt_in(), public.get_active_users()

### Community 19 - "icons.tsx"
Cohesion: 0.25
Nodes (14): Base(), BriefcaseIcon(), ChartIcon(), CodeIcon(), DashboardIcon(), FlaskIcon(), FunctionIcon(), GlobeIcon() (+6 more)

### Community 20 - "lang.tsx"
Cohesion: 0.08
Nodes (34): SUBJECT_ICONS, LoginScreen(), handleLogin(), Props, Actions, signInWithGoogle(), Dict, EN (+26 more)

### Community 21 - "Settings.tsx"
Cohesion: 0.24
Nodes (11): subjectSelectionIssue(), applyColorScheme(), ColorSchemePref, storedColorScheme(), systemPrefersDark(), saveSubject(), ALL_SUBJECTS, Settings() (+3 more)

### Community 22 - "auth.users"
Cohesion: 0.22
Nodes (8): private.state_json(), private.state_json(), private.state_json(), private.advisor_allowlist, private.advisor_allowlisted(), private.state_json(), public.set_subjects(), public.get_top_advisors()

### Community 23 - "keep-alive.yml"
Cohesion: 0.17
Nodes (11): jobs, ping, name, on, schedule, workflow_dispatch, runs-on, steps (+3 more)

### Community 24 - "Dashboard.tsx"
Cohesion: 0.32
Nodes (11): EyeIcon(), EyeOffIcon(), LayersIcon(), LockIcon(), TrophyIcon(), getActivity7d(), deadlineNote(), firstName() (+3 more)

### Community 25 - "check-myia-render.tsx"
Cohesion: 0.29
Nodes (6): actions, base, checks, off, on, render()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Shell.tsx` to `MyIa.tsx`, `App.tsx`, `package.json`, `Leaderboard.tsx`, `check-onboarding.tsx`, `AdvisorStudents.tsx`, `icons.tsx`, `lang.tsx`, `Settings.tsx`, `Dashboard.tsx`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **Should `20261215000000_initial.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.13043478260869565 - nodes in this community are weakly interconnected._
- **Why does `@electric-sql/pglite` connect `package.json` to `test-db.ts`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `App.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06774774774774775 - nodes in this community are weakly interconnected._
- **Why does `useLang()` connect `MyIa.tsx` to `App.tsx`, `Leaderboard.tsx`, `check-onboarding.tsx`, `Shell.tsx`, `AdvisorStudents.tsx`, `lang.tsx`, `Settings.tsx`, `Dashboard.tsx`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07308377896613191 - nodes in this community are weakly interconnected._
- **Should `test-db.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.031746031746031744 - nodes in this community are weakly interconnected._