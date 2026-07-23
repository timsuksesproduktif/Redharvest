# RED HARVEST

Dashboard web untuk monitoring panen, stok gudang, tugas operasional, dan insight distribusi.

## Jalankan Localhost

Aplikasi ini tidak membutuhkan dependency eksternal.

```bash
npm start
```

Lalu buka:

```text
http://localhost:5173
```

Health check:

```text
http://localhost:5173/health
```

## Debugging

```bash
npm run check
npm run smoke
```

## Isi Aplikasi

- `index.html` — struktur halaman utama.
- `styles.css` — desain responsif tema RED HARVEST.
- `script.js` — logika dashboard, CRUD data panen, localStorage, chart, export JSON.
- `server.js` — static server Node.js tanpa dependency.
- `docs/debug-report.md` — catatan debugging.

## Fitur

- Ringkasan total panen, pendapatan, stok aktif, dan tugas prioritas.
- Input/edit/hapus batch panen.
- Filter data berdasarkan pencarian dan status.
- Grafik produksi mingguan berbasis canvas.
- Komposisi grade hasil panen.
- Monitoring gudang dan tugas harian.
- Insight operasional otomatis.
- Export data ke JSON dan reset demo.
