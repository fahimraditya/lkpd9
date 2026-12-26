# Graph Report - LKPD9  (2026-12-26)

## Corpus Check
- 68 files · ~370,424 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .lock 1)

## Summary
- 869 nodes · 2031 edges · 37 communities (34 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7063e444`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- check-onboarding.tsx
- Leaderboard.tsx
- api.ts
- package.json
- test-db.ts
- private.advisor_requests
- compilerOptions
- LoginScreen.tsx
- 20261215001200_showcase_era_admin.sql
- vite-env.d.ts
- types.ts
- AiChat.tsx
- assert
- private.workspaces
- private.workspaces
- check-ai-chat.tsx
- subjects.ts
- 20261215001100_advisor_platform.sql
- icons.tsx
- Settings
- Advisor.tsx
- auth.users
- keep-alive.yml
- Admin.tsx
- Shell.tsx
- AdvisorStudents.tsx
- index.ts
- private.ai_messages
- lang.tsx
- Dashboard.tsx
- MyIa.tsx
- Subject.tsx
- format.ts
- SlotEditor
- useLang
- renderRich

## God Nodes (most connected - your core abstractions)
1. `private.workspaces` - 52 edges
2. `rpc()` - 51 edges
3. `private.profiles` - 48 edges
4. `useLang()` - 47 edges
5. `App()` - 37 edges
6. `Base()` - 34 edges
7. `AiChat()` - 32 edges
8. `Advisor()` - 30 edges
9. `private.advisor_requests` - 24 edges
10. `react` - 23 edges

## Surprising Connections (you probably didn't know these)
- `render()` --calls--> `MyIa()`  [EXTRACTED]
  scripts/check-myia-render.tsx → src/pages/MyIa.tsx
- `LoginScreen()` --indirect_call--> `BookIcon()`  [INFERRED]
  src/components/LoginScreen.tsx → src/components/icons.tsx
- `LoginScreen()` --indirect_call--> `LayersIcon()`  [INFERRED]
  src/components/LoginScreen.tsx → src/components/icons.tsx
- `LoginScreen()` --indirect_call--> `TrophyIcon()`  [INFERRED]
  src/components/LoginScreen.tsx → src/components/icons.tsx
- `pickScheme()` --calls--> `applyColorScheme()`  [EXTRACTED]
  src/pages/Settings.tsx → src/lib/theme.ts

## Import Cycles
- None detected.

## Communities (37 total, 3 thin omitted)

### Community 0 - "check-onboarding.tsx"
Cohesion: 0.11
Nodes (22): checks, edge, quota, sessions, tiers, checks, html, onChangeLine (+14 more)

### Community 1 - "Leaderboard.tsx"
Cohesion: 0.11
Nodes (29): active, advisors, checks, html, progress, getActiveUsers(), getLeaderboard(), getTopAdvisors() (+21 more)

### Community 2 - "api.ts"
Cohesion: 0.16
Nodes (32): App(), mutate(), errorMessage(), LoadingScreen(), parseRoute(), RouteState, SetupScreen(), addMilestone() (+24 more)

### Community 3 - "package.json"
Cohesion: 0.05
Nodes (46): dependencies, @gsap/react@^2.1.2, react@^19.3.1, react-dom@^19.3.1, @supabase/supabase-js@^2.120.0, devDependencies, @electric-sql/pglite@^0.6.3, @types/react@^19.3.4 (+38 more)

### Community 4 - "test-db.ts"
Cohesion: 0.02
Nodes (102): activeHistory, activePhysics, activeUsers, activity, advisorA, advisorB, advisorInbox, advisorList (+94 more)

### Community 5 - "private.advisor_requests"
Cohesion: 0.11
Nodes (28): private.profiles, advisor_messages_request_idx, advisor_requests_advisor_idx, advisor_requests_mentee_idx, private.advisor_messages, private.advisor_requests, public.get_advisor_inbox(), public.get_advisor_messages() (+20 more)

### Community 6 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 7 - "LoginScreen.tsx"
Cohesion: 0.09
Nodes (26): gsap@^3.15.1, gsap, CursorTrail(), blob(), onTick(), readTheme(), resize(), clamp01() (+18 more)

### Community 8 - "20261215001200_showcase_era_admin.sql"
Cohesion: 0.20
Nodes (16): advisor_showcases_subject_idx, private.advisor_showcases, private.app_era, private.showcase_json(), public.clear_showcase_file(), public.get_advisor_showcase(), public.get_advisors(), public.get_app_era() (+8 more)

### Community 11 - "types.ts"
Cohesion: 0.09
Nodes (21): ERA_KEYS, ActivityDay, AdvisorEligibility, AdvisorMessage, AdvisorRequest, AdvisorSummary, AiConfig, AiMessage (+13 more)

### Community 12 - "AiChat.tsx"
Cohesion: 0.15
Nodes (21): react, deleteAiConversation(), getAiConfig(), getAiConversations(), getAiMessages(), renameAiConversation(), sendAiMessage(), applyColorScheme() (+13 more)

### Community 14 - "private.workspaces"
Cohesion: 0.14
Nodes (27): private.milestones, private.workspaces, public.add_milestone(), public.add_source(), public.set_milestone_done(), public.set_draft_url(), public.set_research_question(), item_comments_item_idx (+19 more)

### Community 15 - "private.workspaces"
Cohesion: 0.07
Nodes (18): framework_items_section_idx, framework_items_workspace_idx, framework_sections_workspace_idx, milestones_workspace_idx, private.add_event(), private.framework_items, private.framework_sections, private.progress_events (+10 more)

### Community 16 - "check-ai-chat.tsx"
Cohesion: 0.09
Nodes (27): aiStyleSource, checks, empty, html, pickerSource, pickerTempest, shell, sidebar (+19 more)

### Community 17 - "subjects.ts"
Cohesion: 0.17
Nodes (13): SUBJECT_ICONS, Props, placeholder(), SUBJECT_ACCENTS, SUBJECT_ADVISORS, SUBJECT_BACKGROUNDS, SUBJECT_EXAMPLE_RQS, SUBJECT_GROUPS (+5 more)

### Community 18 - "20261215001100_advisor_platform.sql"
Cohesion: 0.10
Nodes (23): public.delete_milestone(), private.advisor_allowlist, private.advisor_allowlisted(), public.set_advisor_opt_in(), public.get_active_users(), public.get_top_advisors(), public.get_my_advisor_eligibility(), private.advisor_covers_any() (+15 more)

### Community 19 - "icons.tsx"
Cohesion: 0.15
Nodes (27): AiSidebar(), Props, ArrowLeftIcon(), ArrowUpIcon(), Base(), BriefcaseIcon(), ChartIcon(), CloseIcon() (+19 more)

### Community 20 - "Settings"
Cohesion: 0.12
Nodes (14): actions, base, checks, off, on, render(), SubjectPicker(), subjectSelectionIssue() (+6 more)

### Community 21 - "Advisor.tsx"
Cohesion: 0.17
Nodes (25): closeConsultation(), createConsultation(), getAdvisors(), getConsultation(), getShowcaseView(), listAdvisorConsultations(), listAdvisorShowcases(), listMyConsultations() (+17 more)

### Community 22 - "auth.users"
Cohesion: 0.38
Nodes (7): private.state_json(), private.state_json(), private.state_json(), private.state_json(), public.set_subjects(), private.state_json(), private.state_json()

### Community 23 - "keep-alive.yml"
Cohesion: 0.17
Nodes (11): jobs, ping, name, on, schedule, workflow_dispatch, runs-on, steps (+3 more)

### Community 24 - "Admin.tsx"
Cohesion: 0.22
Nodes (16): getAppEra(), listAllShowcasesAdmin(), listProfilesAdmin(), setAdvisorSubjectsAdmin(), setAppEra(), setShowcasePublished(), AdminProfile, ShowcaseSlot (+8 more)

### Community 25 - "Shell.tsx"
Cohesion: 0.22
Nodes (12): KazeIcon(), LogoutIcon(), MenuIcon(), SlidersIcon(), UsersIcon(), ProfileMenu(), Props, NAV (+4 more)

### Community 26 - "AdvisorStudents.tsx"
Cohesion: 0.23
Nodes (16): addItemComment(), getAdvisorStudents(), getStudentWorkspace(), replyConsultation(), setCommentResolved(), AdvisorStudent, Consultation, ItemComment (+8 more)

### Community 27 - "index.ts"
Cohesion: 0.09
Nodes (21): AiMessage, allowedOrigins(), availableTiers(), busyMessage(), callCloudflare(), callGemini(), ConversationRow, corsHeaders() (+13 more)

### Community 28 - "private.ai_messages"
Cohesion: 0.12
Nodes (17): ai_messages_user_created_idx, private.ai_messages, public.clear_ai_messages(), public.get_ai_messages(), public.get_ai_usage_today(), public.record_ai_exchange(), public.get_ai_messages(), ai_conversations_user_updated_idx (+9 more)

### Community 29 - "lang.tsx"
Cohesion: 0.18
Nodes (10): Dict, EN, ID, Lang, LangContext, LangContextValue, LangProvider(), STR (+2 more)

### Community 30 - "Dashboard.tsx"
Cohesion: 0.27
Nodes (13): EraBanner(), EyeIcon(), EyeOffIcon(), LayersIcon(), LockIcon(), TrophyIcon(), getActivity7d(), deadlineNote() (+5 more)

### Community 31 - "MyIa.tsx"
Cohesion: 0.25
Nodes (12): BookIcon(), sectionProgress(), parseYear(), ItemEditor(), ItemEditorRow(), Kerangka(), Ringkasan(), sectionStatusLabel() (+4 more)

### Community 32 - "Subject.tsx"
Cohesion: 0.23
Nodes (10): Actions, findSubject(), AppState, Props, Props, Props, Props, Props (+2 more)

### Community 33 - "format.ts"
Cohesion: 0.18
Nodes (13): calendarDate(), daysUntil(), formatCalendarDate(), formatLongDate(), ITEM_STATUS_LABEL, SectionProgress, SOURCE_KIND_LABEL, SOURCE_STATUS_LABEL (+5 more)

### Community 34 - "SlotEditor"
Cohesion: 0.33
Nodes (9): aiRequest(), removeShowcaseFile(), requireClient(), saveShowcaseSummary(), slugifySubject(), uploadShowcasePdf(), SlotEditor(), onFile() (+1 more)

### Community 35 - "useLang"
Cohesion: 0.38
Nodes (5): useLang(), CommentBlock(), CommentForm(), StudentDraft(), MilestonePanel()

### Community 36 - "renderRich"
Cohesion: 0.80
Nodes (5): renderInline(), renderRich(), flushAll(), flushList(), flushPara()

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `AiChat.tsx` to `check-onboarding.tsx`, `Leaderboard.tsx`, `api.ts`, `package.json`, `Subject.tsx`, `LoginScreen.tsx`, `types.ts`, `check-ai-chat.tsx`, `icons.tsx`, `Advisor.tsx`, `Admin.tsx`, `Shell.tsx`, `AdvisorStudents.tsx`, `lang.tsx`, `Dashboard.tsx`, `MyIa.tsx`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Should `check-onboarding.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11375661375661375 - nodes in this community are weakly interconnected._
- **Why does `@electric-sql/pglite` connect `package.json` to `test-db.ts`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `Leaderboard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10685483870967742 - nodes in this community are weakly interconnected._
- **Why does `useLang()` connect `useLang` to `check-onboarding.tsx`, `Leaderboard.tsx`, `api.ts`, `LoginScreen.tsx`, `types.ts`, `AiChat.tsx`, `check-ai-chat.tsx`, `subjects.ts`, `icons.tsx`, `Settings`, `Advisor.tsx`, `Admin.tsx`, `Shell.tsx`, `AdvisorStudents.tsx`, `lang.tsx`, `Dashboard.tsx`, `MyIa.tsx`, `Subject.tsx`, `SlotEditor`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.050170068027210885 - nodes in this community are weakly interconnected._
- **Should `test-db.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.019230769230769232 - nodes in this community are weakly interconnected._