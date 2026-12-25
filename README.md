# RekapKas Kontraktor v2

Aplikasi pencatatan arus kas, scan nota multi-foto berbasis Gemini AI, dan ekspor laporan Excel mingguan untuk proyek konstruksi. Berjalan offline-first di browser maupun sebagai aplikasi Android (APK) melalui Capacitor.

## Yang Baru di v2.0

- **Identitas Visual & Logo Baru:** Ikon squircle & round adaptif Android (deep slate + emerald glow), splash screen Android 8–12+, favicon vektor, serta manifest PWA.
- **Tampilan Modern + Mode Dark OLED:** Default **Light Mode** yang bersih dengan *toggle* ke **Dark OLED** (`#030617`) di menu garis tiga maupun Pengaturan.
- **Navigasi Profesional:** Header dengan logo di kiri atas & menu hamburger di kanan atas, *slide-over drawer*, dan *bottom navigation bar* 4 tab (`Beranda`, `Scan Nota`, `Riwayat`, `Kas`).
- **Scan Nota Multi-Foto & Instruksi AI:** Unggah beberapa foto nota sekaligus dengan kompresi otomatis sisi klien, kolom catatan/instruksi khusus AI, dan pembersih JSON tahan banting (angka Rupiah, titik ribuan, *code fence*).
- **Perbaikan Bug Kritis:**
  - Nominal **Titipan DO** kini tetap tersimpan utuh di KPI, `RINGKASAN_ARUS_KAS`, `REKAP_PENGELUARAN`, `MINGGU_N`, dan `DATA_SUPPLIER` (hanya dikecualikan dari pengeluaran efektif & saldo).
  - Ekspor & Backup JSON di Android APK menggunakan jalur native `@capacitor/filesystem` + `@capacitor/share`.
  - Restore JSON tidak lagi menghapus `Gemini API Key` lokal jika file cadangan tidak menyertakan key.
  - Penambahan `values/colors.xml` dan `values-v31/styles.xml` untuk mencegah kegagalan resource linking saat build APK.
  - Sheet baru **`REKAP_KATEGORI`** di file Excel (`.xlsx`).
- **Edit Transaksi & Manajemen Supplier Lengkap:** Pencarian riwayat, filter minggu/status/kategori, edit transaksi langsung, *rename* supplier otomatis (*cascade*), serta mode *Merge/Replace* saat memulihkan JSON.

## Struktur Laporan Excel (`.xlsx`)

| Sheet | Isi |
| --- | --- |
| `RINGKASAN_ARUS_KAS` | Kartu KPI, kas masuk, kas keluar efektif, saldo berjalan, dan keterangan Titipan DO |
| `REKAP_PENGELUARAN` | Rekap pengeluaran material/operasional, upah, dan info Titipan DO per minggu |
| `REKAP_KATEGORI` | Breakdown jumlah transaksi, nominal, porsi (%), dan Titipan DO per kategori |
| `MINGGU_1` .. `MINGGU_N` | Rincian transaksi harian per minggu dengan subtotal efektif + baris info DO |
| `DATA_SUPPLIER` | Rekap jumlah transaksi, pengeluaran efektif, Titipan DO, dan nilai bruto per supplier |

## Privasi & Keamanan Data

- Seluruh data disimpan secara lokal (`localStorage` dengan kunci `rekapkas_kontraktor_v1`) — tidak ada server eksternal yang menyimpan transaksi Anda.
- Backup JSON secara default **tidak** menyertakan Gemini API Key agar aman dibagikan.
- Aturan `.gitignore` memblokir file backup JSON, CSV, Excel, keystore, dan folder foto nota agar tidak pernah terunggah ke repositori publik.

## Teknologi

- **Frontend:** React 19, Vite, Tailwind CSS v4
- **Ikon & Spreadsheet:** Lucide React, ExcelJS
- **Runtime Android:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`)
- **Otomatisasi Build APK:** GitHub Actions (`ubuntu-latest`, Node.js 24, Java 21 Temurin)

## Build & Menjalankan Secara Lokal

```bash
git clone https://github.com/Goodril/rekapkas-kontraktor.git
cd rekapkas-kontraktor
npm install
npm run dev
```

Untuk produksi web & sinkronisasi Android:

```bash
npm run build
npx cap sync android
```

Untuk build APK otomatis lewat GitHub Actions: push ke branch `main` atau jalankan manual lewat **Actions → Build Android APK → Run workflow**. File `app-debug.apk` akan tersedia sebagai artefak `rekapkas-kontraktor-apk`.

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).

## Pembuat

**Abdiel Mahardika Purnama**
- GitHub: [@Goodril](https://github.com/Goodril)
- Email: abdielmahardika85@gmail.com
