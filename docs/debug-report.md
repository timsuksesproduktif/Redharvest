# RED HARVEST Debug Report

Tanggal: 2026-07-23

## Ringkasan

Aplikasi RED HARVEST dibuat sebagai dashboard web statis tanpa dependency eksternal. Server lokal menggunakan modul bawaan Node.js sehingga dapat langsung dijalankan tanpa `npm install`.

## Pemeriksaan yang Disiapkan

- Syntax check: `npm run check`
- Smoke test localhost: `npm run smoke`
- Health endpoint: `GET /health`
- Port default: `5173`

## Fitur yang Dicek

- Dashboard metrik total panen, pendapatan, stok aktif, dan tugas prioritas.
- CRUD data panen dengan localStorage.
- Filter pencarian dan status batch.
- Grafik canvas produksi mingguan.
- Komposisi grade, stok gudang, tugas harian, insight operasional.
- Export data ke JSON.
- Reset data demo.

## Cara Menjalankan

```bash
npm start
```

Buka:

```text
http://localhost:5173
```

Health check:

```text
http://localhost:5173/health
```
