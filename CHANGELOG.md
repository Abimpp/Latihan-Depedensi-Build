# Changelog

Semua perubahan penting pada proyek ini didokumentasikan di file ini.

## [1.0.0] - 2026-12-15

### Added
- Inisialisasi proyek standar pengelolaan dependensi dan build (`package.json`, `.nvmrc`, `.gitignore`, `.env.example`, `index.js`).
- Multi-stage `Dockerfile` menggunakan `node:20.11.1-alpine` dan `npm ci`.
- Pipeline CI GitHub Actions (`.github/workflows/ci.yml`) dengan 4 job: `lint`, `test`, `build`, `security-audit`.
- Konfigurasi `.github/dependabot.yml` untuk pembaruan dependensi terjadwal bulanan.
- Dokumentasi keputusan dependensi (`docs/dependencies.md`) dan laporan latihan/studi kasus (`LAPORAN.md`).

### Security
- Upgrade `express` dari `4.18.2` ke `4.22.3` (exact pin) untuk menutup 7 kerentanan pada transitive dependencies (`body-parser`, `cookie`, `path-to-regexp`, `qs`, `send`, `serve-static`). Hasil `npm audit` kini `0 vulnerabilities`.
