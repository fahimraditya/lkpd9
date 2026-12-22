# TASKS — LKPD9

Checklist kerja lanjutan agar pengembangan tetap terarah. Setiap item selesai → commit kecil & push ke `origin main`.

## Selesai (Baseline)

- [x] Hubungkan repo lokal ke `https://github.com/fahimraditya/lkpd9.git`
- [x] Commit & push perubahan lokal (`EraBanner` overdue state, mobile filter layout, i18n ID/EN, `README.md`, `graphify-out/`)
- [x] Dokumentasikan kondisi aktual proyek di `PRD.md`

## Prioritas Berikutnya

- [ ] **Verifikasi build & check lokal:**
  - [ ] Jalankan `bun run build` untuk memastikan TypeScript & Vite build bersih
  - [ ] Jalankan `bun run test:db` untuk memverifikasi seluruh migration Supabase dengan PGlite
  - [ ] Jalankan script render check (`test:render`, `test:onboarding`, `test:settings`, `test:leaderboard`)
- [ ] **Rapikan file root (opsional):**
  - [ ] Review apakah file prototipe/aset lama (`prototype-*.png`, `bracket.glb`, `bracket.png`, `bracket.sculta`, `LKPD9.jpeg`, `supabase/.DS_Store`) masih dibutuhkan di repo
- [ ] **Lanjutkan fitur berikutnya:**
  - [ ] *(Tambahkan fitur/bugfix berikutnya di sini; jika ada fitur besar baru, Anda bisa merancangnya dengan menyertakan `PRD.md` sebagai konteks di bikinpakeai.com)*
- [ ] **Alur Git:**
  - [ ] Pastikan `opencode` / terminal lokal tetap push ke `fahimraditya/lkpd9` dengan akun `gh` aktif `fahimraditya`
  - [ ] Gunakan branch terpisah untuk fitur besar, merge ke `main` setelah terverifikasi
