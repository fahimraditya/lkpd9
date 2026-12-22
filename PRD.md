# PRD — LKPD9

> Living document yang dirangkum dari kondisi aktual repository `fahimraditya/lkpd9`.

## 1. Ringkasan Produk

**LKPD9** adalah aplikasi web untuk membantu siswa melacak dan mengelola progres *Internal Assessment* (IA) lintas mata pelajaran dengan dukungan autentikasi Google, peran Advisor/Supervisor, Leaderboard, sistem Era global, serta panel Superadmin.

## 2. Tech Stack

- **Frontend:** React 19, TypeScript 7, Vite 8, GSAP (`@gsap/react`), hash-based routing (`src/App.tsx`).
- **Backend / Database:** Supabase Auth (Google OAuth) & Postgres (schema `private` untuk tabel domain, akses browser melalui RPC `public`).
- **Testing & Verifikasi:** `bun test`, `scripts/test-db.ts` (PGlite), script render check (`check-myia-render.tsx`, `check-onboarding.tsx`, `check-settings.tsx`, `check-leaderboard.tsx`).
- **Konfigurasi:** `.env.example` → `.env.local` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).

## 3. Peran Pengguna

1. **Siswa (Student):** menyelesaikan onboarding nama asli, memilih 4 mata pelajaran, mengisi Research Question, sumber referensi, milestone, draft URL, dan mengatur privasi/berbagi progres.
2. **Advisor (Allowlisted):** mengakses daftar siswa bimbingan (`Advisor`, `AdvisorStudents`), melakukan review terbatas sesuai cakupan, memberi komentar, dan mengelola slot showcase.
3. **Superadmin:** mengelola pengaturan era global (`EraBanner`), moderasi, dan administrasi platform melalui halaman `Admin`.

## 4. Fitur yang Sudah Diimplementasikan

- [x] **Autentikasi & Onboarding:** Google OAuth via Supabase, `SetupScreen` (saat env belum lengkap), `LoginScreen`, `OnboardingScreen` (nama asli wajib).
- [x] **Dashboard (`#/`)**: ringkasan progres, banner era global (`EraBanner` termasuk status *overdue* saat era berakhir), aktivitas 7 hari.
- [x] **My IA (`#/my-ia`)**: manajemen item IA, Research Question, sumber referensi (tambah/status/hapus), milestone (tambah/selesai/hapus), draft URL, komentar advisor.
- [x] **Subjects (`#/subjects`, `#/subjects/:id`)**: pemilihan 4 mata pelajaran (`SubjectPicker`) dan detail per mata pelajaran.
- [x] **Leaderboard (`#/leaderboard`)**: peringkat siswa, filter chip per mata pelajaran (responsif di mobile), pengurutan.
- [x] **Advisor (`#/advisor`)**: eligibility check, daftar siswa bimbingan, review & komentar, showcase slots.
- [x] **Superadmin (`#/admin`)**: panel administrasi & pengaturan era global.
- [x] **Settings (`#/settings`)**: pengaturan profil, opsi `shareProgress`, `advisorOptIn`, tema, dan bahasa (ID / EN via `src/lib/lang.tsx`).
- [x] **UI/UX & Polish:** i18n (Bahasa Indonesia & Inggris), tema, cursor fog glow (`CursorTrail`), legal pages, `DotHands`, hover tokens.
- [x] **Database Migrations:** 13 migration berurutan di `supabase/migrations/` (`initial` s.d. `showcase_era_admin`).

## 5. Struktur Utama

- `src/pages/` — `Dashboard`, `MyIa`, `Subjects`, `Subject`, `Leaderboard`, `Advisor`, `AdvisorStudents`, `Admin`, `Settings`.
- `src/components/` — `Shell`, `LoginScreen`, `OnboardingScreen`, `SetupScreen`, `EraBanner`, `SubjectPicker`, `ProfileMenu`, `CursorTrail`, `DotHands`, `icons`.
- `src/lib/` — `api`, `actions`, `supabase`, `types`, `validation`, `subjects`, `lang`, `theme`, `format`.
- `supabase/migrations/` — skema & RPC Postgres.
- `scripts/` — utilitas verifikasi DB, render check, dan admin Supabase.
- `docs/superpowers/plans/` — catatan rencana teknis fitur yang sudah ada.
- `graphify-out/` — *knowledge graph* kodebase (lihat `AGENTS.md`).

## 6. Out of Scope (Saat Ini)

- Penulisan ulang arsitektur dari nol.
- Fitur baru di luar daftar `TASKS.md` sebelum verifikasi build/test & deploy berjalan stabil.
