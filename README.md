# Dashboard Complaint Hub

Dashboard interaktif dan API untuk data complaint per hub. Sumber data: Google Spreadsheet "Complaint".

    Google Spreadsheet  ->  API di Vercel (/api)  ->  Dashboard (public/index.html)

## Deploy ke Vercel

1. Di Vercel: **Add New > Project**, lalu import repo ini dari GitHub.
2. Framework Preset: **Other**. Pengaturan lain sudah ada di `vercel.json`.
3. Isi Environment Variables (lihat tabel), lalu **Deploy**.

Setiap push ke branch `main` akan otomatis di-deploy ulang.

| Variable | Wajib | Isi |
|---|---|---|
| `DASHBOARD_PASSWORD` | Disarankan | Password untuk membuka dashboard dan API. Bila kosong, siapa pun yang punya link bisa membukanya. |
| `SHEET_ID` | Tidak | ID spreadsheet lain, bila sumbernya berpindah. |
| `SHEET_GID` | Tidak | Nomor `gid` sheet. Bila kosong, sheet pertama yang dibaca. |

Setelah mengubah variable, lakukan **Redeploy**.

## API

### `GET /api/complaints`
Daftar tiket. Kolom `kasus_utama` bernilai `true` untuk satu tiket di tiap kasus unik.

### `GET /api/summary?group=tipe`
Jumlah per kelompok dan per hub. Pilihan `group`: `tipe`, `alasan`, `tanggal`, `hub`, `produk`, `brand`, `sku`, `picker`, `driver`.

### Filter untuk kedua endpoint

| Parameter | Contoh |
|---|---|
| `hub` | `tendean` (boleh sebagian nama) |
| `from`, `to` | `2026-12-01` |
| `tipe`, `produk`, `brand`, `picker`, `driver` | `produk=Fresh` (harus sama persis) |
| `unik` | `1`: satu invoice + satu nama SKU dihitung sekali |

Contoh:

    curl -u admin:PASSWORD "https://NAMA-PROJECT.vercel.app/api/summary?group=picker&hub=tendean&unik=1"

Username bebas, yang diperiksa hanya password. API hanya membaca data, tidak mengubah spreadsheet. Hasil disimpan sekitar 1 menit, jadi perubahan di spreadsheet tidak langsung terlihat.

## Aturan spreadsheet

- Akses: "Siapa saja yang memiliki link" (Viewer).
- Jangan mengubah nama atau urutan kolom.
- Format tanggal: bulan/tanggal/tahun, misalnya `12/31/2026`.
- `nama_customer` tidak pernah diminta oleh API.

`public/data/complaint.csv` adalah cadangan per 31 Desember 2026, hanya dipakai bila API gagal.
