# Latihan Dependensi & Build (Pertemuan 13)

Proyek standar pengelolaan dependensi dan build untuk mata kuliah **Standarisasi Coding — Pertemuan 13**.

## Cara Menjalankan & Build

1. Gunakan versi Node.js sesuai `.nvmrc` (`20.11.1`):
   ```bash
   nvm use
   ```
2. Install dependensi secara reproducible menggunakan lockfile:
   ```bash
   npm ci
   ```
3. Salin `.env.example` menjadi `.env` jika perlu menyesuaikan environment:
   ```bash
   cp .env.example .env
   ```
4. Jalankan lint, test, dan build:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
5. Jalankan aplikasi:
   ```bash
   npm start
   ```

## Dokumentasi Terkait
- [LAPORAN.md](LAPORAN.md) — Laporan lengkap Latihan 1–6 dan Studi Kasus 1–3 sesuai template Bagian D.
- [docs/dependencies.md](docs/dependencies.md) — Alasan pemilihan dependensi, kebijakan update, dan Studi Kasus 1 (*Dependency Hell*).
- [CHANGELOG.md](CHANGELOG.md) — Catatan perubahan dan perbaikan keamanan.

## Checklist Serah Terima Tugas (Bagian F)
- [x] Repo Git dengan `package-lock.json` ter-commit (tidak di-`.gitignore`)
- [x] `.nvmrc` ada & dipakai di `.github/workflows/ci.yml`
- [x] `Dockerfile` multi-stage menggunakan `npm ci`
- [x] Workflow CI `.github/workflows/ci.yml` (4 job: `lint`, `test`, `build`, `security-audit`) — siap dijalankan saat push ke GitHub
- [x] `npm audit` bersih (`0 vulnerabilities`) & terdokumentasi di `CHANGELOG.md` dan `LAPORAN.md`
- [x] Laporan lengkap sesuai template Bagian D (`LAPORAN.md`)
- [x] Semua pertanyaan refleksi tiap latihan dijawab
