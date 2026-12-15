# Dokumentasi Dependensi & Studi Kasus 1 ("Dependency Hell")

## 1. Alasan Pemilihan Dependensi Proyek

| Dependensi | Versi | Kategori | Alasan Pemilihan | Transitive Dependencies |
| :--- | :--- | :--- | :--- | :--- |
| `express` | `4.22.3` (exact) | Production (`dependencies`) | Framework HTTP minimalis dan stabil untuk REST API; tidak memerlukan framework berat dan mudah diaudit. | 67 paket (termasuk `body-parser`, `cookie`, `qs`, dll.) |
| Built-in `node:test` & `node --check` | Bawaan Node.js | Development / CI | Meminimalkan dependensi eksternal (prinsip 3.2.d) sehingga attack surface dan ukuran `node_modules` tetap kecil. | 0 paket |

### Kebijakan Update Dependensi
- **Patch (`x.y.Z`)**: Update otomatis via Dependabot/CI setelah test lulus.
- **Minor (`x.Y.z`)**: Review ringan, jalankan `npm test` dan `npm audit`.
- **Major (`X.y.z`)**: Review mendalam, baca changelog/migration guide, uji di branch terpisah, dan lakukan regression testing menyeluruh.

---

## 2. Studi Kasus 1 — "Dependency Hell"

### Skenario
Tim memiliki 2 service yang harus berjalan di **satu server** yang sama:
- **Service A** membutuhkan `libX@1.x`
- **Service B** membutuhkan `libX@2.x` (memiliki *breaking change* terhadap versi `1.x`)

### Langkah 1: Identifikasi Konflik
Jalankan `npm ls libX` pada masing-masing direktori proyek untuk mencatat versi aktual serta jalur dependensi (*direct* vs *transitive*):

```bash
# Di folder service-a
npm ls libX
# Output contoh: service-a@1.0.0 -> libX@1.4.2

# Di folder service-b
npm ls libX
# Output contoh: service-b@1.0.0 -> libX@2.1.0
```

### Langkah 2: Pemilihan Strategi (Isolasi Container — Rekomendasi)

```mermaid
flowchart LR
    Host["Satu Server Host (Docker Engine)"]
    Host --> C1["Container Service A (port 3001)"]
    Host --> C2["Container Service B (port 3002)"]
    C1 --> N1["node_modules/libX@1.4.2"]
    C2 --> N2["node_modules/libX@2.1.0"]
```

Dengan **Isolasi Container**, masing-masing service memiliki `Dockerfile`, `package-lock.json`, dan `node_modules` sendiri yang terisolasi di dalam container masing-masing, meskipun berjalan di satu server host yang sama.

### Bukti Konfigurasi

**`service-a/Dockerfile`**
```dockerfile
FROM node:20.11.1-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3001
CMD ["node", "index.js"]
```

**`service-b/Dockerfile`**
```dockerfile
FROM node:20.11.1-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3002
CMD ["node", "index.js"]
```

**`docker-compose.yml` (orkestrasi di satu server)**
```yaml
services:
  service-a:
    build: ./service-a
    ports:
      - "3001:3001"
  service-b:
    build: ./service-b
    ports:
      - "3002:3002"
```

*(Alternatif jika menggunakan Monorepo `npm workspaces`)*:
Di root `package.json`, deklarasikan `"workspaces": ["packages/service-a", "packages/service-b"]`. npm akan melakukan hoisting versi yang kompatibel ke root dan menyimpan versi yang berbeda (`libX@1.x` vs `libX@2.x`) di `node_modules` lokal masing-masing workspace, namun keduanya tetap berbagi runtime Node.js yang sama.

### Langkah 3: Analisis Trade-off Strategi

| Strategi | Kelebihan | Kekurangan / Trade-off | Kapan Dipilih |
| :--- | :--- | :--- | :--- |
| **Isolasi Container (Rekomendasi)** | Isolasi total (dependensi, runtime, OS library); nol konflik versi; deployment independen. | Overhead resource RAM/disk lebih besar karena menjalankan beberapa container. | Service terpisah yang butuh stabilitas & independensi penuh di satu server. |
| **Monorepo (`npm workspaces`)** | Satu repository, mudah share kode internal, npm otomatis nested `node_modules` jika versi bentrok. | Berbagi versi runtime Node.js yang sama; tooling monorepo lebih kompleks. | Service saling berbagi library internal dan dikelola satu tim. |
| **Dependency Resolution (`overrides`/`resolutions`)** | Hanya satu versi `libX` terpasang sehingga ukuran bundle lebih kecil. | Berisiko *runtime error* jika `libX@2.x` memiliki *breaking change* terhadap Service A. | Hanya jika terpaksa satu runtime dan API yang dipakai kompatibel. |
