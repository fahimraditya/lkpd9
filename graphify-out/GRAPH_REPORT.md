# Graph Report - LKPD9  (2026-12-25)

## Corpus Check
- 68 files · ~369,489 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 5 file(s) not represented in the graph (top: (none) 3, .example 1, .lock 1)

## Summary
- 866 nodes · 2027 edges · 28 communities (25 shown, 3 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 35 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `35755d2b`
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
- DotHands.tsx
- 20261215001200_showcase_era_admin.sql
- vite-env.d.ts
- useLang
- LoginScreen.tsx
- assert
- private.workspaces
- private.workspaces
- scripts
- Leaderboard.tsx
- 20261215001100_advisor_platform.sql
- icons.tsx
- check-myia-render.tsx
- dependencies
- auth.users
- keep-alive.yml
- LoginScreen
- useLang
- index.ts
- private.ai_messages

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
- `LoginScreen()` --indirect_call--> `UsersIcon()`  [INFERRED]
  src/components/LoginScreen.tsx → src/components/icons.tsx

## Import Cycles
- None detected.

## Communities (28 total, 3 thin omitted)

### Community 0 - "check-onboarding.tsx"
Cohesion: 0.11
Nodes (22): checks, edge, quota, sessions, tiers, checks, html, onChangeLine (+14 more)

### Community 1 - "Leaderboard.tsx"
Cohesion: 0.11
Nodes (29): active, advisors, checks, html, progress, getActiveUsers(), getLeaderboard(), getTopAdvisors() (+21 more)

### Community 2 - "api.ts"
Cohesion: 0.06
Nodes (89): App(), mutate(), errorMessage(), LoadingScreen(), parseRoute(), RouteState, ERA_KEYS, SetupScreen() (+81 more)

### Community 3 - "package.json"
Cohesion: 0.15
Nodes (17): devDependencies, @electric-sql/pglite@^0.6.3, @types/react@^19.3.4, @types/react-dom@^19.3.0, typescript@^7.0.2, vite@^8.3.0, @vitejs/plugin-react@^6.3.1, name (+9 more)

### Community 4 - "test-db.ts"
Cohesion: 0.02
Nodes (102): activeHistory, activePhysics, activeUsers, activity, advisorA, advisorB, advisorInbox, advisorList (+94 more)

### Community 5 - "private.advisor_requests"
Cohesion: 0.11
Nodes (28): private.profiles, advisor_messages_request_idx, advisor_requests_advisor_idx, advisor_requests_mentee_idx, private.advisor_messages, private.advisor_requests, public.get_advisor_inbox(), public.get_advisor_messages() (+20 more)

### Community 6 - "compilerOptions"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, allowSyntheticDefaultImports, esModuleInterop, isolatedModules, jsx, lib, module (+13 more)

### Community 7 - "DotHands.tsx"
Cohesion: 0.24
Nodes (11): clamp01(), DotHands(), drawPose(), handTransform(), readInk(), render(), resize(), LEVELS (+3 more)

### Community 8 - "20261215001200_showcase_era_admin.sql"
Cohesion: 0.20
Nodes (16): advisor_showcases_subject_idx, private.advisor_showcases, private.app_era, private.showcase_json(), public.clear_showcase_file(), public.get_advisor_showcase(), public.get_advisors(), public.get_app_era() (+8 more)

### Community 11 - "useLang"
Cohesion: 0.05
Nodes (62): EraBanner(), BookIcon(), EyeIcon(), EyeOffIcon(), LayersIcon(), LockIcon(), TrophyIcon(), getActivity7d() (+54 more)

### Community 12 - "LoginScreen.tsx"
Cohesion: 0.21
Nodes (11): gsap, react, CursorTrail(), blob(), onTick(), readTheme(), resize(), PARTICLES (+3 more)

### Community 14 - "private.workspaces"
Cohesion: 0.14
Nodes (27): private.milestones, private.workspaces, public.add_milestone(), public.add_source(), public.set_milestone_done(), public.set_draft_url(), public.set_research_question(), item_comments_item_idx (+19 more)

### Community 15 - "private.workspaces"
Cohesion: 0.07
Nodes (18): framework_items_section_idx, framework_items_workspace_idx, framework_sections_workspace_idx, milestones_workspace_idx, private.add_event(), private.framework_items, private.framework_sections, private.progress_events (+10 more)

### Community 16 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, admin:supabase, build, dev, preview, test, test:ai, test:ai-edge (+5 more)

### Community 17 - "Leaderboard.tsx"
Cohesion: 0.06
Nodes (46): SUBJECT_ICONS, Props, SubjectPicker(), Actions, Dict, EN, ID, Lang (+38 more)

### Community 18 - "20261215001100_advisor_platform.sql"
Cohesion: 0.10
Nodes (23): public.delete_milestone(), private.advisor_allowlist, private.advisor_allowlisted(), public.set_advisor_opt_in(), public.get_active_users(), public.get_top_advisors(), public.get_my_advisor_eligibility(), private.advisor_covers_any() (+15 more)

### Community 19 - "icons.tsx"
Cohesion: 0.06
Nodes (69): checks, empty, html, shell, sidebar, tierLabels, tierNames, AI_MODEL_STORAGE_KEY (+61 more)

### Community 20 - "check-myia-render.tsx"
Cohesion: 0.22
Nodes (8): react-dom@^19.3.1, react-dom, actions, base, checks, off, on, render()

### Community 21 - "dependencies"
Cohesion: 0.29
Nodes (7): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, react@^19.3.1, @supabase/supabase-js@^2.120.0, @gsap/react, @supabase/supabase-js

### Community 22 - "auth.users"
Cohesion: 0.38
Nodes (7): private.state_json(), private.state_json(), private.state_json(), private.state_json(), public.set_subjects(), private.state_json(), private.state_json()

### Community 23 - "keep-alive.yml"
Cohesion: 0.17
Nodes (11): jobs, ping, name, on, schedule, workflow_dispatch, runs-on, steps (+3 more)

### Community 24 - "LoginScreen"
Cohesion: 0.33
Nodes (4): GoogleIcon(), LoginScreen(), handleLogin(), signInWithGoogle()

### Community 26 - "useLang"
Cohesion: 0.10
Nodes (33): actions, checks, menu, menuCompact, off, on, profile(), state() (+25 more)

### Community 27 - "index.ts"
Cohesion: 0.09
Nodes (21): AiMessage, allowedOrigins(), availableTiers(), busyMessage(), callCloudflare(), callGemini(), ConversationRow, corsHeaders() (+13 more)

### Community 28 - "private.ai_messages"
Cohesion: 0.12
Nodes (17): ai_messages_user_created_idx, private.ai_messages, public.clear_ai_messages(), public.get_ai_messages(), public.get_ai_usage_today(), public.record_ai_exchange(), public.get_ai_messages(), ai_conversations_user_updated_idx (+9 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `LoginScreen.tsx` to `check-onboarding.tsx`, `Leaderboard.tsx`, `api.ts`, `package.json`, `DotHands.tsx`, `useLang`, `Leaderboard.tsx`, `icons.tsx`, `dependencies`, `useLang`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Should `check-onboarding.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11375661375661375 - nodes in this community are weakly interconnected._
- **Why does `@electric-sql/pglite` connect `package.json` to `test-db.ts`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Leaderboard.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10685483870967742 - nodes in this community are weakly interconnected._
- **Why does `useLang()` connect `useLang` to `check-onboarding.tsx`, `Leaderboard.tsx`, `api.ts`, `useLang`, `LoginScreen.tsx`, `Leaderboard.tsx`, `icons.tsx`, `LoginScreen`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05898989898989899 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.14619883040935672 - nodes in this community are weakly interconnected._