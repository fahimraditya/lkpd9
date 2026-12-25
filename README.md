<div align="center">

<img src="public/LKPD9.png" alt="Logo LKPD9" width="132" />

# LKPD9

**Lembaga Kelancaran PD 09** — ruang kerja IA pribadi untuk siswa IB SMA Pradita Dirgantara.

Dari drafting RQ pertama sampai **Golden Ticket** di tangan, semuanya di satu tempat.

[![Live Site](https://img.shields.io/badge/Live-lkpd9.vercel.app-142b4a?style=for-the-badge&logo=vercel&logoColor=white)](https://lkpd9.vercel.app)
[![AI Assistant](https://img.shields.io/badge/Kaze_AI-100%25_Gratis-142b4a?style=for-the-badge&logo=openai&logoColor=white)](#kaze-ai-assistant--chatbot-100-gratis)
[![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=black)](https://supabase.com)
[![GSAP](https://img.shields.io/badge/GSAP-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com)

</div>

![Portal Pembuka LKPD9 — gerbang batu kuno dengan medali emas](docs/screenshots/portal.jpg)

## Daftar Isi

- [Tentang LKPD9](#tentang-lkpd9)
- [Fitur Utama](#fitur-utama)
- [Kaze AI Assistant — Chatbot 100% Gratis](#kaze-ai-assistant--chatbot-100-gratis)
- [Galeri](#galeri)
- [Tech Stack](#tech-stack)
- [Mulai Cepat](#mulai-cepat)
- [Setup Supabase](#setup-supabase)
- [Setup Google OAuth](#setup-google-oauth)
- [Commands](#commands)
- [Deployment](#deployment)
- [Struktur Proyek](#struktur-proyek)

## Tentang LKPD9

LKPD9 adalah aplikasi web internal untuk siswa **SMA Pradita Dirgantara angkatan PD 09** dalam melacak progres *Internal Assessment* (IA). Tujuan akhirnya sangat konkret: **Golden Ticket** — izin pulang saat libur Desember yang mensyaratkan tanda tangan supervisor guru untuk keempat subject IA.

Perjalanan dibagi menjadi tiga era global yang mengikuti kalender sekolah:

| Era | Fase | Garis selesai |
|---|---|---|
| **Drafting** | Menyusun kerangka: 1 RQ utama + 2 RQ cadangan, Bab 1–3, appendix, dan sitasi | Paket drafting lengkap per subject |
| **Supervisor Era** | RQ diajukan ke supervisor; bila ditolak beralih ke backup; lanjut pengumpulan dan analisis data | RQ disetujui supervisor, data selesai |
| **Golden Ticket** | Mengumpulkan tanda tangan supervisor keempat subject | Golden ticket di tangan |

Tim proyek sosial LKPD9 — siswa yang memulai lebih awal — berperan sebagai **Advisor**: mereka menyusun drafting terlebih dahulu, lalu membimbing teman seangkatannya. Website ini adalah portal, ruang kerja, papan pengingat, dan asisten AI untuk keseluruhan perjalanan itu.

## Fitur Utama

| Peran | Yang bisa dilakukan |
|---|---|
| **Siswa** | Dashboard progres, My IA, 4 subject pilihan, Call My Advisor, Leaderboard, **Kaze AI Assistant**, dan kontrol berbagi progres |
| **Advisor** | Aktif otomatis, Meet Your Client, konsultasi per subject, komentar per item, dan showcase drafting PDF per slot RQ |
| **Superadmin** | Akses penuh lintas subject, pengaturan era global, penugasan multi-bimbingan advisor, dan moderasi showcase |

<details>
<summary><b>Lihat detail fitur per peran</b></summary>

### Siswa

- **Dashboard** — ringkasan progres IA, langkah berikutnya, aktivitas 7 hari, tenggat terdekat, dan banner era global beserta hitung mundur.
- **My IA** — kerangka per bagian (Research Question, kerangka argumen, metodologi, batas dan etika), sumber referensi, milestone, tautan draft, dan komentar advisor.
- **Subject** — tepat 4 subject pilihan (wajib ≥ 1 dari Group 3, 4, dan 5), template/panduan per subject, dan bantuan RQ.
- **Call My Advisor** — direktori advisor per subject dengan status online (heartbeat presence), konsultasi per subject yang bisa dibalas semua advisor di subject itu, dan etalase hasil IA/daftar drafting advisor (PDF dalam tab + ringkasan terstruktur).
- **Leaderboard** — peringkat progres, advisor terbaik, dan paling rajin dalam baris horizontal bermedali (1 emas, 2 perak, 3 perunggu), dengan filter subject dan sortir.
- **Kaze AI Assistant** (`#/ai`) — chatbot gratis dengan tiga model, sidebar percakapan (cari, rename, hapus), riwayat per akun, tema terang/gelap, dan kuota harian yang adil. Detail di [bagian khusus](#kaze-ai-assistant--chatbot-100-gratis).
- **Bagikan progres** — kontrol privasi: nama dan progres hanya muncul di leaderboard bila diaktifkan.

### Advisor

- **Aktif otomatis** untuk akun terpilih (allowlist) — tanpa aktivasi manual.
- **Meet Your Client** — daftar siswa yang mengambil subject bimbingannya, progres dan komentar terbuka tiap siswa, buka ruang IA lengkap siswa (read-only) untuk memberi komentar per item.
- **Konsultasi subject** — membaca dan membalas semua konsultasi siswa pada subject bimbingannya.
- **Showcase drafting** — mengunggah PDF per slot RQ (Utama, Backup 1, Backup 2; maksimal 10 MB), mengisi ringkasan manual (Bab 1, teori Bab 2 + rumus, alat/bahan/metode Bab 3, daftar source, rencana appendix), dan menerbitkannya per slot sebagai etalase reputasi.

### Superadmin

- Akses penuh lintas subject: semua progres siswa, semua konsultasi dan komentar, semua slot showcase — dibatasi hanya pada satu email terverifikasi.
- **Panel Superadmin** (`#/admin`): mengatur era global, menetapkan subject multi-bimbingan per advisor, dan moderasi showcase terbitan.

</details>

## Kaze AI Assistant — Chatbot 100% Gratis

<p align="center">
  <img src="public/kaze-logo.png" alt="Kaze AI Assistant" width="150" />
</p>

Butuh teman mikir untuk RQ, kerangka argumen, atau strategi drafting? **Kaze** hadir langsung di sidebar LKPD9 (`#/ai`) dan berjalan **100% di atas free tier** — tanpa billing, tanpa API key di browser.

| Model | Karakter | Provider (free tier) | Kuota harian |
|---|---|---|---|
| **Kaze Breeze 1.1** | Ringan & cepat untuk pertanyaan singkat | Cloudflare Workers AI | masuk kuota total |
| **Kaze Gale 1.1** | Seimbang untuk sebagian besar tugas IA | Google Gemini API | masuk kuota total |
| **Kaze Tempest 1.1** | Mendalam untuk analisis & argumen panjang | Cloudflare Workers AI | **maks. 10 pesan/hari** |

- **Total kuota default:** 50 pesan per user per hari (`AI_DAILY_LIMIT`), dengan batas khusus Tempest 10 pesan (`AI_TEMPEST_DAILY_LIMIT`).
- **Pemilih model transparan:** tampilan memakai nama Kaze + logo transparan; nama provider/model asli tidak pernah bocor ke UI atau browser.
- **Percakapan tersimpan:** sidebar bisa mencari, mengganti judul, menghapus percakapan, dan kembali ke chat sebelumnya — semua ter-scope ke akun masing-masing.
- **Pemilihan otomatis:** saat kuota Tempest habis atau model belum aktif, pilihan otomatis turun ke mode Auto agar chat tetap jalan.
- **Privasi:** JWT diverifikasi di Edge Function, API key hanya disimpan di function secrets, dan UI mengingatkan untuk tidak mengirim data pribadi/sensitif.
- **Tema & aksesibilitas:** terang/gelap mengikuti preferensi, live region untuk pesan, dan animasi menghormati `prefers-reduced-motion`.

> [!NOTE]
> Kuota gratis mengikuti kebijakan provider dan bisa berubah sewaktu-waktu. Data pada free tier dapat digunakan provider untuk meningkatkan produk — jangan kirim data pribadi atau sensitif.

## Galeri

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/login.jpg" alt="Landing login LKPD9" /></td>
    <td width="50%"><img src="docs/screenshots/dashboard.jpg" alt="Dashboard progres IA siswa" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Landing login dengan dot-matrix hands</sub></td>
    <td align="center"><sub>Dashboard: era global, langkah berikutnya, progres</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/leaderboard.jpg" alt="Leaderboard horizontal bermedali" /></td>
    <td width="50%"><img src="docs/screenshots/advisor.jpg" alt="Direktori Call My Advisor" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Leaderboard medali emas–perak–perunggu</sub></td>
    <td align="center"><sub>Call My Advisor: kartu landscape + status online</sub></td>
  </tr>
</table>

## Tech Stack

| Layer | Teknologi |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, GSAP (`@gsap/react`) |
| Styling | CSS variables design tokens (navy/gold), tema terang/gelap via meta `color-scheme` |
| Backend | Supabase Auth (Google OAuth) + Postgres |
| Akses data | RPC `public.*` (security definer) di atas skema `private` — browser tidak pernah mengakses tabel langsung |
| Hosting | Vercel (frontend statis) · Supabase (database, auth, storage) |
| AI Assistant | Supabase Edge Function `ai-chat` (Deno) → Cloudflare Workers AI (Breeze, Tempest) + Google Gemini (Gale) |
| Penyimpanan showcase | Bucket privat `advisor-pdfs` (maks 10 MB/file, PDF saja) |

### Arsitektur singkat

- SPA satu halaman dengan **hash routing** (`#/ai`, `#/my-ia`, `#/leaderboard`, `#/advisor`, `#/admin`, dst.) di `src/App.tsx`.
- Seluruh keadaan aplikasi dibaca lewat satu RPC `get_my_state` dan diubah lewat RPC kecil per aksi (`set_subjects`, `create_consultation`, `touch_presence`, dst.) di `src/lib/api.ts`.
- Pembatas akses ditegakkan di SQL: advisor hanya melihat siswa pada subject bimbingannya (`private.advisor_covers_subject`), superadmin menembus semua scope lewat satu fungsi `private.is_superadmin`.
- AI Assistant memanggil Edge Function `ai-chat` yang memverifikasi JWT, mengecek kuota per tier lewat RPC `get_ai_usage_by_tier`, memanggil provider, lalu menyimpan percakapan lewat `record_ai_exchange`.
- Animasi pembuka (portal tersegel) dan mikrointeraksi memakai GSAP; semua animasi menghormati `prefers-reduced-motion`.

## Mulai Cepat

Syarat: [Bun](https://bun.sh) dan akun Supabase + Google Cloud untuk OAuth.

```sh
bun install
cp .env.example .env.local
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.local
bun run dev
```

Server berjalan di <http://127.0.0.1:5173/>.

### Environment variables

| Nama | Wajib | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | ya | URL proyek Supabase (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | ya | Publishable/anon key Supabase |
| `SUPABASE_ACCESS_TOKEN` | opsional | Personal access token — hanya untuk `bun run admin:supabase` (jangan pernah di-commit; `.env.local` sudah di-ignore) |

## Setup Supabase

1. Buat project Supabase baru.
2. Jalankan migration secara berurutan di SQL Editor (atau via MCP `apply_migration` / `bun run admin:supabase apply`):

   | # | File | Isi |
   |---|---|---|
   | 0000 | `initial.sql` | Skema inti, auth, workspace IA |
   | 0001 | `features.sql` | Advisor requests/chat, milestones, leaderboard awal |
   | 0002 | `profile_fields.sql` | Field profil (bio, share progress) |
   | 0003 | `advisor_scope.sql` | Scope advisor per subject |
   | 0004 | `advisor_strict.sql` | Allowlist advisor wajib |
   | 0005 | `subjects_four.sql` | Tepat 4 subject (≥1 per Group 3/4/5) |
   | 0006 | `leaderboard_subjects.sql` | Filter subject leaderboard |
   | 0007 | `leaderboard_rankings.sql` | Kategori peringkat advisor |
   | 0008 | `advisor_eligibility.sql` | Status kelayakan advisor untuk UI |
   | 0009 | `activity_7d.sql` | Aktivitas 7 hari |
   | 0010 | `client_applications.sql` | Topik pengajuan client |
   | 0011 | `advisor_platform.sql` | Superadmin, aktif otomatis, presence, konsultasi, showcase v1 |
   | 0012 | `showcase_era_admin.sql` | Slot showcase per RQ, bucket PDF privat, era global, panel admin |
   | 0013 | `ai_chat.sql` | Riwayat AI Assistant per user, kuota harian, RPC `get_ai_messages` / `record_ai_exchange` |
   | 0014 | `ai_tiers.sql` | Kolom `tier` / `model` / `provider` per pesan, validasi tingkat, RPC exchange 5 argumen |
   | 0015 | `ai_sessions.sql` | Percakapan AI per sesi (sidebar), RPC daftar/rename/hapus percakapan, riwayat per percakapan |
   | 0016 | `ai_quota_tiers.sql` | Kuota harian per tingkat AI (`get_ai_usage_by_tier`) untuk batas Tempest |

3. Di **Authentication → Providers**, aktifkan Google dan isi Client ID/Secret.
4. Di **Authentication → URL Configuration**, atur:
   - Site URL: domain produksi (mis. `https://lkpd9.vercel.app`)
   - Redirect URLs: domain produksi (`https://<domain-produksi>/**`) **dan** alamat dev (`http://127.0.0.1:5173/**`, `http://localhost:5173/**`)

## Setup Google OAuth

1. Buat OAuth client di Google Cloud Console (**Web application**).
2. **Authorized JavaScript origins:** `http://127.0.0.1:5173` dan domain produksi.
3. **Authorized redirect URI:** `https://<project-ref>.supabase.co/auth/v1/callback`
4. Masukkan Client ID dan Client Secret ke provider Google di Supabase.
5. (Opsional, untuk branding layar login) Di **Google Auth Platform → Branding**, isi nama aplikasi, logo, email pendukung, serta URL homepage, [Kebijakan Privasi](https://lkpd9.vercel.app/privacy/) dan [Syarat & Ketentuan](https://lkpd9.vercel.app/terms/) produksi.

## Commands

| Perintah | Keterangan |
|---|---|
| `bun run dev` | Server pengembangan di `127.0.0.1:5173` |
| `bun run build` | Type-check + build production ke `dist/` |
| `bun run preview` | Pratinjau build production secara lokal |
| `bun run test:db` | Verifikasi seluruh rantai migrasi + assertion RPC di PGlite (201 assertion) |
| `bun run test:render` | Render check My IA |
| `bun run test:onboarding` | Render check onboarding |
| `bun run test:settings` | Render check Settings |
| `bun run test:leaderboard` | Render check Leaderboard |
| `bun run test:ai` | Render check AI Assistant, sidebar, model picker, dan batas kuota |
| `bun run test:ai-edge` | Static check Edge Function multi-provider + migrasi tier/sesi/kuota |
| `bun run admin:supabase check` | Verifikasi objek produksi (butuh `SUPABASE_ACCESS_TOKEN`) |
| `bun run admin:supabase apply <file.sql>` | Terapkan file migrasi langsung ke produksi |
| `bun run admin:supabase auth-get` / `auth-set …` | Baca/ubah konfigurasi URL auth |
| `bun run admin:supabase ai-key <key> [model]` | Simpan `GEMINI_API_KEY` (dan opsional `GEMINI_MODEL`) ke function secrets |
| `bun run admin:supabase ai-cloudflare [breeze] [tempest]` | Simpan `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` dari env (opsional override model) ke function secrets |
| `bun run admin:supabase ai-deploy` | Deploy/perbarui Edge Function `ai-chat` |

## Setup AI Assistant (100% Gratis)

AI Assistant memakai **Cloudflare Workers AI free tier** untuk Breeze (`@cf/openai/gpt-oss-20b`) dan Tempest (`@cf/openai/gpt-oss-120b`), serta **Google Gemini API free tier** untuk Gale (`gemini-3.5-flash-lite`), semuanya dipanggil dari Supabase Edge Function `ai-chat`. API key tidak pernah masuk ke browser; tier yang providernya belum diset otomatis ditandai belum aktif di UI.

1. **Ambil kredensial gratis:**
   - **Cloudflare:** dashboard Cloudflare → AI → Workers AI (pakai free allocation 10.000 Neuron/hari), lalu buat API token dengan izin **Workers AI Read + Edit**. Catat Account ID (32 karakter hex).
   - **Google Gemini:** buka <https://aistudio.google.com/apikey> → *Create API key* di project **tanpa billing** → salin key. Cek *Rate Limits* di AI Studio untuk model `gemini-3.5-flash-lite`.
2. **Terapkan migrasi (urut):**
   ```sh
   bun run admin:supabase apply supabase/migrations/20261225000000_ai_chat.sql
   bun run admin:supabase apply supabase/migrations/20261225000001_ai_tiers.sql
   bun run admin:supabase apply supabase/migrations/20261225000002_ai_sessions.sql
   bun run admin:supabase apply supabase/migrations/20261225000003_ai_quota_tiers.sql
   ```
3. **Simpan secret provider ke function secrets** (butuh `SUPABASE_ACCESS_TOKEN`):
   ```sh
   # Gale — Google Gemini
   bun run admin:supabase ai-key "PASTE_API_KEY_KAMU"
   # opsional: tentukan model lain (default: gemini-3.5-flash-lite)
   bun run admin:supabase ai-key "PASTE_API_KEY_KAMU" "gemini-3.5-flash-lite"

   # Breeze + Tempest — Cloudflare (satu pasang Account ID + token untuk keduanya)
   export CLOUDFLARE_ACCOUNT_ID="32-karakter-hex-akun-kamu"
   read -rs CLOUDFLARE_API_TOKEN && export CLOUDFLARE_API_TOKEN
   bun run admin:supabase ai-cloudflare
   # opsional: override model Breeze / Tempest
   bun run admin:supabase ai-cloudflare "@cf/openai/gpt-oss-20b" "@cf/openai/gpt-oss-120b"
   ```
   Alternatif lewat CLI Supabase: `bunx supabase secrets set GEMINI_API_KEY="..." CLOUDFLARE_ACCOUNT_ID="..." CLOUDFLARE_API_TOKEN="..." --project-ref <ref>`. Token tidak pernah ditampilkan atau ditulis ke repo.
4. **Deploy function:** `bun run admin:supabase ai-deploy`
5. **Deploy frontend** (`vercel deploy --prod --yes`), lalu buka `#/ai` dari sidebar dan kirim satu pesan per tier.

Opsional secret tambahan: `AI_DAILY_LIMIT` (default `50` pesan/user/hari), `AI_TEMPEST_DAILY_LIMIT` (default `10` pesan Tempest/user/hari), `AI_ALLOWED_ORIGINS` (origin tambahan dipisah koma, untuk preview deployment), `CLOUDFLARE_BREEZE_MODEL`, `CLOUDFLARE_TEMPEST_MODEL`, `GEMINI_MODEL`. Semua secret diatur lewat `ai-key` / `ai-cloudflare` / Dashboard → Edge Functions → Secrets — **jangan** pernah memberi prefix `VITE_` atau menaruhnya di `.env.local`.

Catatan gratis: batas laju Gemini dan kuota Neuron Cloudflare dihitung per project/akun dan bisa berubah. Mode reasoning `gpt-oss` memakai Neuron lebih banyak untuk pertanyaan panjang (Breeze ~1,8× lebih hemat dari Tempest pada sapaan singkat), dan data free tier dapat dipakai provider untuk meningkatkan produk — UI menampilkan peringatan untuk tidak mengirim data pribadi/sensitif.

## Deployment

Frontend di-host di Vercel; database di Supabase. **Terapkan migrasi database sebelum deploy frontend** yang memakainya, agar RPC baru sudah tersedia saat UI baru tayang.

```sh
bun run build
bun run admin:supabase apply supabase/migrations/<file>.sql   # atau apply_migration via MCP
vercel deploy --prod --yes
```

Setelah deploy, pastikan setup redirect di langkah Supabase di atas sudah mencakup domain produksi, lalu verifikasi halaman utama dan `/privacy/` / `/terms/` di domain live.

## Struktur Proyek

```
src/
  App.tsx            rute hash + state sesi + heartbeat presence
  components/        Shell (sidebar), AiSidebar, AiModelPicker, LoginScreen, CursorTrail, EraBanner, ikon
  pages/             Dashboard, MyIa, Subjects/Subject, Leaderboard, AiChat,
                     Advisor, AdvisorStudents, Admin, Settings
  lib/               api (RPC client), lang (i18n ID/EN), subjects, types, theme
supabase/migrations/ 17 migration dari skema inti sampai kuota per tier AI Assistant
supabase/functions/ai-chat/  Edge Function proxy AI (verifikasi JWT, model Kaze, kuota, riwayat)
public/
  LKPD9.png  kaze-logo.png  kaze-mark.png  logo-lkpd9.png  subjects/  privacy/  terms/
scripts/           test-db (PGlite), render checks, supabase-admin CLI
docs/screenshots/  tangkapan layar untuk README ini
```

## Dokumentasi Terkait

- [PRD](PRD.md) — dokumen kebutuhan produk yang selalu diperbarui mengikuti kondisi repo
- [TASKS](TASKS.md) — daftar tugas yang hidup
- [Kebijakan Privasi](https://lkpd9.vercel.app/privacy/) · [Syarat & Ketentuan](https://lkpd9.vercel.app/terms/)

## Catatan Privasi

Seluruh tabel domain berada di schema `private`; browser hanya memanggil RPC `public` yang ter-scope per peran. Akun baru menyelesaikan onboarding nama asli sebelum Dashboard tersedia. Data IA bersifat privat per akun — progres hanya tampil di leaderboard bila pemiliknya mengaktifkan berbagi progres.

---

<div align="center">
<sub>© 2026 Tim LKPD9 — Lembaga Kelancaran PD 09 · Dibuat oleh siswa IB, untuk siswa IB.</sub>
</div>
