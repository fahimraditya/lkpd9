# LKPD9

Aplikasi web React + TypeScript + Vite dengan Supabase Auth (Google) dan Postgres.

## Run locally

```sh
bun install
cp .env.example .env.local
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
bun run dev
```

Server berjalan di `http://127.0.0.1:5173/`.

## Supabase setup

1. Buat project Supabase baru.
2. Jalankan migration `supabase/migrations/20261215000000_initial.sql` di SQL Editor.
3. Di Authentication > Providers, aktifkan Google dan isi Client ID/Secret.
4. Di Authentication > URL Configuration, tambahkan `http://127.0.0.1:5173/` ke Redirect URLs.
5. Salin Project URL dan anon/public key ke `.env.local`.

## Google OAuth setup

1. Buat OAuth client di Google Cloud Console (Web application).
2. Authorized JavaScript origins: `http://127.0.0.1:5173` dan domain produksi.
3. Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Masukkan Client ID dan Client Secret ke provider Google di Supabase.

## Commands

```sh
bun run build      # tsc --noEmit && vite build
bun test           # (belum ada unit test frontend)
bun run test:db    # verifikasi migration dengan PGlite
```

## Notes

- Semua tabel domain berada di schema `private`; browser hanya memanggil RPC `public`.
- Akun baru menyelesaikan onboarding nama asli sebelum Dashboard tersedia.
- Data IA bersifat privat per akun.
