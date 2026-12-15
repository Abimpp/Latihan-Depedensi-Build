# Laporan Praktikum & Studi Kasus: Standar Pengelolaan Dependensi dan Build

Dokumen ini disusun sesuai template **Bagian D** untuk **Latihan 1–6** dan **Studi Kasus 1–3**.

---

# Laporan: Latihan 1 — Manifest & Lockfile

## 1. Tujuan
Memahami perbedaan peran *manifest file* (`package.json`) dan *lockfile* (`package-lock.json`) dalam mencatat dependensi langsung (*direct*) maupun tidak langsung (*transitive*).

## 2. Environment
- OS: Windows
- Node: `v24.21.0` (target `.nvmrc`: `20.11.1`)
- npm: `11.19.0`
- Docker: Tidak terpasang di mesin lokal

## 3. Langkah & Perintah
```powershell
# Melihat entri express pada package-lock.json
Select-String -Path package-lock.json -Pattern '"node_modules/express"' -Context 0,3

# Menghitung jumlah total dependensi yang terpasang
(npm.cmd ls --all --parseable | Measure-Object -Line).Lines
```

## 4. Hasil
Output pencarian di `package-lock.json`:
```text
> package-lock.json:238:    "node_modules/express": {
  package-lock.json:239:      "version": "4.18.2",
  package-lock.json:240:      "resolved": "https://registry.npmjs.org/express/-/express-4.18.2.tgz",
  package-lock.json:241:      "integrity": "sha512-5/PsL6iGPdfQ/lKM1UuielYgv3BUoJfz1aUwU9vHZ+J7gyvwdQXFEBIEIaxeGf0GIcreATNyBExtalisDbuMqQ==",
```
Jumlah baris `npm ls --all --parseable`: **`69`** (1 root project + 68 paket dependensi).
Padahal di `package.json`, `dependencies` hanya mendeklarasikan **1 direct dependency** (`express`).

## 5. Analisis
`package.json` hanya mencatat dependensi tingkat pertama (*direct dependency*). Saat `npm install` dijalankan, npm menyelesaikan seluruh *dependency tree* beserta *transitive dependency* (seperti `body-parser`, `cookie`, `qs`, `debug`, dll.) dan mengunci versi, URL tarball (`resolved`), serta hash kriptografi (`integrity` SHA-512) di `package-lock.json`.

## 6. Kesimpulan & Refleksi
1. **Mengapa `package.json` tidak cukup untuk menjamin build reproducible?**
   Karena `package.json` tidak mencatat versi persis dari puluhan *transitive dependency* (yang umumnya memakai *SemVer range* seperti `^` atau `~`), maupun hash integritasnya. Dua mesin bisa mendapatkan versi *transitive dependency* berbeda meski `package.json` sama.
2. **Apa yang terjadi jika `package-lock.json` dihapus lalu `npm install` dijalankan lagi?**
   npm akan melakukan resolusi ulang dari registry dan berpotensi mengunduh versi *minor*/*patch* terbaru untuk *transitive dependency* (atau *direct dependency* jika memakai range), sehingga hasil build tidak lagi identik dengan sebelumnya.

---

# Laporan: Latihan 2 — Reproducible Install (`npm ci` vs `npm install`)

## 1. Tujuan
Membuktikan bahwa `npm ci` menghasilkan isi `node_modules` yang identik secara deterministik pada setiap instalasi.

## 2. Environment
- OS: Windows
- Node: `v24.21.0`
- npm: `11.19.0`
- Docker: Tidak terpasang

## 3. Langkah & Perintah
```powershell
# Install pertama
Remove-Item -Recurse -Force node_modules
npm.cmd ci
Get-ChildItem -Recurse -File node_modules | Get-FileHash -Algorithm SHA256 | ForEach-Object { "$($_.Hash) $($_.Path)" } | Sort-Object | Out-File -Encoding utf8 hash1.txt

# Install kedua
Remove-Item -Recurse -Force node_modules
npm.cmd ci
Get-ChildItem -Recurse -File node_modules | Get-FileHash -Algorithm SHA256 | ForEach-Object { "$($_.Hash) $($_.Path)" } | Sort-Object | Out-File -Encoding utf8 hash2.txt

# Bandingkan
Compare-Object (Get-Content hash1.txt) (Get-Content hash2.txt)
```

## 4. Hasil
```text
added 68 packages in 956ms
added 68 packages in 918ms
IDENTIK (0 differences)
```
Perbandingan SHA-256 seluruh file di dalam `node_modules` antara instalasi pertama dan kedua menghasilkan **0 perbedaan** (`IDENTIK`).

## 5. Analisis
`npm ci` (Clean Install) membaca `package-lock.json` secara ketat, menghapus `node_modules` lama, dan mengekstrak paket dengan versi serta checksum `integrity` yang persis sama tanpa memodifikasi `package-lock.json`. Jika `package.json` dan `package-lock.json` tidak sinkron, `npm ci` akan langsung gagal (*fail fast*).

## 6. Kesimpulan & Refleksi
1. **Kapan `npm install` masih boleh dipakai?**
   Saat development lokal ketika ingin menambah, menghapus, atau memperbarui paket sehingga `package-lock.json` memang perlu diperbarui.
2. **Mengapa `npm ci` lebih cepat di CI?**
   Karena `npm ci` melewati tahap *dependency resolution* (langsung memakai pohon dependensi yang sudah terkunci di `package-lock.json`) dan langsung mengekstrak paket dari cache/registry.

---

# Laporan: Latihan 3 — Pin Versi vs Range

## 1. Tujuan
Memahami dampak penggunaan *SemVer range* (`^4.18.2`) dibandingkan versi *exact* (`4.18.2`) terhadap determinisme build.

## 2. Environment
- OS: Windows
- Node: `v24.21.0`
- npm: `11.19.0`
- Docker: Tidak terpasang

## 3. Langkah & Perintah
```bash
# Kondisi A: Range di package.json ("express": "^4.18.2") tanpa lockfile
rm -rf node_modules package-lock.json
npm install
npm ls express

# Kondisi B: Exact pin di package.json ("express": "4.18.2")
```

## 4. Hasil
- **Sebelum (dengan `^4.18.2` tanpa lockfile)**: npm berhak menginstal versi minor terbaru di seri `4.x` (misalnya `4.22.3` yang kini tersedia di registry), sehingga versi yang terpasang berubah seiring waktu.
- **Sesudah (dengan exact pin `4.22.3` + `package-lock.json`)**: versi `express` selalu terkunci pada `4.22.3` di setiap environment.

## 5. Analisis
Tanda `^` mengizinkan pembaruan *minor* dan *patch* otomatis (`>=4.18.2 <5.0.0`). Jika lockfile tidak ada atau diabaikan, build hari ini dan build bulan depan dapat menghasilkan kode dependensi yang berbeda. Untuk aplikasi, pin versi *exact* + komitmen lockfile adalah standar wajib.

## 6. Kesimpulan & Refleksi
1. **Untuk *library* vs *aplikasi*, mana yang sebaiknya pakai range?**
   *Library* sebaiknya memakai *range* (`^`) agar tidak memaksa aplikasi pengguna menginstal versi duplikat yang bentrok. *Aplikasi* wajib memakai versi *exact* + lockfile agar build production deterministik.
2. **Apa risiko memakai `"latest"`?**
   Sangat berbahaya karena bisa menarik perubahan *major* dengan *breaking change* secara tiba-tiba, merusak build production tanpa peringatan, dan rentan terhadap *supply chain attack*.

---

# Laporan: Latihan 4 — Audit Keamanan

## 1. Tujuan
Menemukan kerentanan keamanan pada dependensi menggunakan `npm audit` dan memperbaikinya secara terkontrol.

## 2. Environment
- OS: Windows
- Node: `v24.21.0`
- npm: `11.19.0`
- Docker: Tidak terpasang

## 3. Langkah & Perintah
```powershell
npm.cmd audit
npm.cmd audit fix --force
# Setelah fix, pin kembali versi exact di package.json ke 4.22.3
npm.cmd install
npm.cmd audit
npm.cmd test
```

## 4. Hasil
**Sebelum perbaikan (`express@4.18.2`):**
```text
body-parser  <=1.20.8 (Severity: high)
cookie       <0.7.0
path-to-regexp <=0.1.12 (Severity: high)
qs           <=6.16.0 (Severity: moderate)
send         <0.19.0
serve-static <=1.16.0

7 vulnerabilities (3 low, 1 moderate, 3 high)
```

**Sesudah perbaikan (`express@4.22.3` exact):**
```text
found 0 vulnerabilities
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

## 5. Analisis
Meskipun `package.json` hanya mencantumkan 1 dependensi (`express@4.18.2`), 7 kerentanan muncul melalui *transitive dependencies*. Dengan melakukan upgrade ke `express@4.22.3` (masih dalam major `4.x`), mem-pin versi exact, dan menjalankan `npm test`, seluruh kerentanan teratasi tanpa merusak fungsionalitas aplikasi.

## 6. Kesimpulan & Refleksi
1. **Apa arti severity `high` vs `critical`?**
   `high` berarti kerentanan serius yang cukup mudah dieksploitasi atau berdampak signifikan (mis. DoS/XSS pada kondisi tertentu). `critical` adalah tingkat paling darurat (mis. *Remote Code Execution* tanpa autentikasi) yang harus ditambal segera.
2. **Mengapa `npm audit fix --force` berisiko?**
   Karena flag `--force` mengizinkan upgrade lintas versi *major* yang mengandung *breaking change*, sehingga bisa merusak kompatibilitas API dan membuat aplikasi gagal berjalan.

---

# Laporan: Latihan 5 — Build Docker Multi-Stage

## 1. Tujuan
Menyiapkan konfigurasi container multi-stage yang reproducible dan berukuran kecil menggunakan `npm ci`.

## 2. Environment
- OS: Windows
- Node: `v24.21.0`
- npm: `11.19.0`
- Docker: Tidak terpasang di mesin lokal (file `Dockerfile` dibuat dan diverifikasi strukturnya)

## 3. Langkah & Perintah
File `Dockerfile` telah dibuat dengan 2 stage (`builder` dan runtime). Perintah yang dijalankan pada environment dengan Docker:
```bash
docker build -t latihan-app:1.0.0 .
docker images latihan-app
docker run -d -p 3000:3000 --name latihan latihan-app:1.0.0
curl http://localhost:3000
docker stop latihan && docker rm latihan
```

## 4. Hasil
- `Dockerfile` menggunakan base image terkunci `node:20.11.1-alpine`, `COPY package*.json ./`, `RUN npm ci`, dan multi-stage copy hanya `/app/dist` serta `/app/node_modules`.
- *(Catatan: eksekusi `docker build` belum dapat dijalankan langsung pada mesin ini karena Docker Engine tidak terinstal).*

## 5. Analisis
Penggunaan tag spesifik `node:20.11.1-alpine` (bukan `latest`) dan `npm ci` memastikan environment container konsisten dengan `.nvmrc` dan `package-lock.json`.

## 6. Kesimpulan & Refleksi
1. **Mengapa multi-stage build menghasilkan image lebih kecil?**
   Karena stage akhir hanya menyalin artefak hasil build (`dist/`) dan dependensi runtime, sementara file sumber mentah, cache build, dan *devDependencies* dari stage `builder` dibuang.
2. **Mengapa `COPY package*.json` dilakukan sebelum `COPY . .`?**
   Untuk memanfaatkan *Docker layer caching*. Selama `package.json` dan `package-lock.json` tidak berubah, layer `RUN npm ci` akan diambil dari cache meskipun kode di `index.js` sering berubah.

---

# Laporan: Latihan 6 — CI/CD dengan GitHub Actions

## 1. Tujuan
Mengotomatiskan pemeriksaan `lint`, `test`, `build`, dan `security-audit` pada setiap `push` dan `pull_request` ke branch `main`.

## 2. Environment
- OS: Windows
- Node: `v24.21.0`
- npm: `11.19.0`
- CI Platform: GitHub Actions (`.github/workflows/ci.yml`)

## 3. Langkah & Perintah
1. Membuat `.github/workflows/ci.yml` dengan 4 job: `lint`, `test`, `build` (`needs: [lint, test]`), dan `security-audit` (`needs: build`).
2. Setiap job membaca versi Node.js dari `.nvmrc` (`node-version-file: '.nvmrc'`) dan menjalankan `npm ci`.
3. Validasi lokal seluruh command CI:
   ```powershell
   npm.cmd run lint
   npm.cmd test
   npm.cmd run build
   npm.cmd audit --audit-level=high
   ```

## 4. Hasil
Eksekusi lokal seluruh langkah CI berhasil dengan exit code `0`:
- `Lint passed for 3 files.`
- `tests 2 | pass 2 | fail 0`
- `Build succeeded: dist/index.js created.`
- `found 0 vulnerabilities`

*(Catatan: tab Actions di GitHub dapat diamati setelah repository ini di-push ke remote GitHub).*

## 5. Analisis
Pipeline mengikuti standar `[Lint] -> [Test] -> [Build] -> [Scan/Security]` dari clean checkout dengan `npm ci`, sehingga kode yang memiliki *syntax error* atau gagal test akan langsung menghentikan pipeline sebelum tahap build dan audit berjalan.

## 6. Kesimpulan & Refleksi
1. **Mengapa job `security-audit` bergantung pada `build`?**
   Agar audit keamanan hanya dijalankan pada kode yang sudah terbukti lolos lint, test, dan berhasil di-build, sehingga tidak membuang resource CI untuk kode yang rusak.
2. **Apa fungsi `concurrency` di workflow?**
   Membatalkan run CI lama yang masih berjalan pada branch/PR yang sama (`cancel-in-progress: true`) ketika ada commit baru, sehingga menghemat waktu antrean dan runner CI.

---

# Laporan: Studi Kasus 1 — "Dependency Hell"

## 1. Tujuan
Menyelesaikan konflik versi antara Service A (`libX@1.x`) dan Service B (`libX@2.x` dengan *breaking change*) yang harus berjalan di satu server.

## 2. Environment
- Arsitektur target: Satu server host menjalankan 2 service Node.js.

## 3. Langkah & Perintah
1. Identifikasi konflik menggunakan `npm ls libX` pada masing-masing service.
2. Pilih strategi **Isolasi Container** (masing-masing service memiliki `Dockerfile` & container terpisah, diorkestrasi via `docker-compose.yml`).
3. Dokumentasikan keputusan, diagram arsitektur, dan trade-off di `docs/dependencies.md`.

## 4. Hasil
Lihat dokumentasi lengkap beserta diagram Mermaid, contoh `Dockerfile`, `docker-compose.yml`, dan tabel perbandingan trade-off di [docs/dependencies.md](docs/dependencies.md).

## 5. Analisis
Isolasi container menghilangkan konflik `node_modules` sepenuhnya karena masing-masing service memiliki filesystem, lockfile, dan runtime sendiri meskipun berada di satu server fisik yang sama.

## 6. Kesimpulan & Refleksi
Jangan memaksakan *single runtime* atau `resolutions`/`overrides` jika terdapat *breaking change* antar versi major; isolasi container adalah solusi paling aman dan maintainable.

---

# Laporan: Studi Kasus 2 — "Build Tidak Reproducible"

## 1. Tujuan
Mendiagnosis dan memperbaiki kasus "build di laptop developer sukses, tetapi di CI gagal dengan error `module not found`".

## 2. Environment
- Laptop developer vs Runner CI (GitHub Actions Ubuntu).

## 3. Langkah & Perintah (Diagnosis 5 Langkah)
1. **Cek lockfile**: `git ls-files | grep lock` — Memastikan `package-lock.json` ter-commit dan tidak masuk `.gitignore`.
2. **Cek perintah install**: Memeriksa apakah CI memakai `npm install` atau `npm ci`.
3. **Cek versi Node**: Memeriksa keberadaan `.nvmrc` dan apakah `actions/setup-node` membacanya (`node-version-file: '.nvmrc'`).
4. **Cek cache**: Memastikan cache CI menggunakan key berbasis hash `package-lock.json` (`cache: 'npm'`).
5. **Cek environment**: Memeriksa apakah ada variabel environment yang dibutuhkan saat build (didokumentasikan di `.env.example`).

## 4. Hasil (Diff Perbaikan Standar)
```diff
# .gitignore
- package-lock.json

# .github/workflows/ci.yml
      - uses: actions/setup-node@v4
        with:
-         node-version: '20'
+         node-version-file: '.nvmrc'
+         cache: 'npm'
-     - run: npm install
+     - run: npm ci
```

## 5. Analisis
Error `module not found` di CI umumnya disebabkan oleh `package-lock.json` yang tidak di-commit, perbedaan versi Node/npm antara lokal dan CI, atau cache CI yang basi/tidak terikat pada lockfile.

## 6. Kesimpulan & Refleksi
Standarisasi `.nvmrc` + `package-lock.json` ter-commit + `npm ci` menjamin environment lokal dan CI identik.

---

# Laporan: Studi Kasus 3 — "Dependensi Usang & Rentan"

## 1. Tujuan
Menangani laporan `npm audit` (12 vulnerability, 3 critical) secara sistematis tanpa gegabah menjalankan `npm audit fix --force` langsung di branch `main`.

## 2. Environment
- Proyek Node.js dengan `npm audit` dan Dependabot (`.github/dependabot.yml`).

## 3. Langkah & Perintah
1. **Klasifikasi** kerentanan per *severity* dan ketersediaan fix *non-breaking*.
2. **Prioritas** `critical`/`high` terlebih dahulu, cek apakah *direct* atau *transitive*.
3. **Uji di branch terpisah** (`git checkout -b fix/security-audit`).
4. Jalankan `npm audit fix` (*non-breaking*) dulu → `npm test`.
5. Untuk *breaking change*: baca changelog, sesuaikan kode, lakukan regression test.
6. Aktifkan **Dependabot** (`.github/dependabot.yml`) agar pembaruan rutin terjadwal.
7. Dokumentasikan di `CHANGELOG.md`.

## 4. Hasil
**Tabel Klasifikasi Vulnerability (contoh kasus proyek ini sebelum perbaikan):**

| Paket | Severity | Jalur Dependensi | Status Fix | Rencana Penanganan |
| :--- | :--- | :--- | :--- | :--- |
| `body-parser` | High | `express -> body-parser` | Upgrade `express@4.22.3` | Tahap 1: Uji di branch terpisah, update `express` exact |
| `path-to-regexp` | High | `express -> path-to-regexp` | Upgrade `express@4.22.3` | Tahap 1: Teratasi bersama upgrade `express` |
| `qs` | Moderate | `express -> qs` | Upgrade `express@4.22.3` | Tahap 1: Teratasi bersama upgrade `express` |
| `cookie`, `send`, `serve-static` | Low | `express -> ...` | Upgrade `express@4.22.3` | Tahap 1: Teratasi bersama upgrade `express` |

Setelah perbaikan bertahap diterapkan dan diuji:
- `npm audit` → **`found 0 vulnerabilities`**
- `npm test` → **`2/2 pass`**
- Dependabot aktif di `.github/dependabot.yml` dan tercatat di `CHANGELOG.md`.

## 5. Analisis
Menjalankan `npm audit fix --force` secara membabi buta berisiko memicu *breaking change* ke versi major baru di production. Pendekatan bertahap di branch terpisah + pengujian otomatis + Dependabot bulanan menjaga keamanan sekaligus stabilitas aplikasi.

## 6. Kesimpulan & Refleksi
Keamanan dependensi adalah proses berkelanjutan (*continuous*), bukan tindakan reaktif satu kali.
