# Dashboard Complaint Hub

Dashboard interaktif untuk total complaint per hub, dengan summary table.

## Sumber data

`index.html` membaca langsung dari [Google Spreadsheet Complaint](https://docs.google.com/spreadsheets/d/1KCo45iCVUoKDUyzQHRKGG9bPo8j9v58itBFnbFI8xGg/edit) saat dibuka, lalu setiap 5 menit. Tambah atau ubah baris di spreadsheet, dan dashboard ikut berubah.

- Spreadsheet harus dibagikan ke "Siapa saja yang memiliki link" (Viewer).
- Yang dibaca adalah sheet pertama. Untuk sheet lain, isi `GID` di `index.html`.
- Jangan mengubah nama atau urutan kolom.
- Format tanggal: bulan/tanggal/tahun, misalnya `12/31/2026`.
- Kolom `nama_customer` tidak diminta dan tidak ditampilkan.

`data/complaint.csv` adalah salinan cadangan per 31 Desember 2026 tanpa nama customer. File ini hanya dipakai jika spreadsheet gagal dimuat.

## Menampilkan di GitHub Pages

Settings > Pages > Source: Deploy from a branch > `main` / `(root)` > Save.

Isi halaman memuat nomor invoice serta nama picker dan driver. Situs GitHub Pages umumnya bisa dibuka publik, juga bila repo-nya private.

## Cara hitung

- **Semua tiket:** setiap baris dihitung.
- **Kasus unik:** satu invoice + satu nama SKU dihitung sekali.
