# RekapKas Kontraktor

Aplikasi pencatatan arus kas dan rekap nota belanja proyek konstruksi yang berjalan di browser maupun sebagai aplikasi Android (APK) melalui Capacitor. Dibangun untuk merapikan rekap nota harian ke laporan Excel mingguan secara offline-first, ringan, dan terpisah di perangkat masing-masing pengguna.

## Latar Belakang

Di lapangan, nota belanja material, upah, dan operasional proyek sering menumpuk per hari dalam berbagai format. RekapKas Kontraktor menyatukan pencatatan deposit, pengeluaran, pengecekan typo nota, pengelompokan mingguan otomatis, hingga pembuatan laporan Excel (`.xlsx`) terstruktur langsung dari perangkat Android tanpa bergantung pada server eksternal.

## Fitur Utama

- **Arus Kas & Master Supplier:** Pencatatan pemasukan (deposit), pengeluaran, serta pengelolaan daftar supplier per proyek.
- **Pengelompokan Mingguan Dinamis:** Tanggal default menyesuaikan hari saat aplikasi dibuka, dan tanggal mulai proyek (`startDate`) dapat diatur ulang dengan filter riwayat per minggu.
- **Alur Draft Koreksi Nota:** Setiap entri nota masuk ke tahap pengecekan sebelum disahkan ke rekap untuk meminimalkan typo nominal, tanggal, atau nama supplier.
- **Toggle Titipan DO:** Memisahkan transaksi *Titipan DO* agar tetap tercatat di riwayat dan laporan supplier, tetapi dikecualikan dari total pengeluaran efektif.
- **Ekspor Excel Multi-Sheet (`.xlsx`):** Menggunakan `exceljs` untuk menghasilkan workbook terstruktur siap kirim langsung dari aplikasi.
- **Simpan / Bagikan Native di Android:** Menggunakan `@capacitor/filesystem` dan `@capacitor/share` saat berjalan di APK agar file `.xlsx` membuka panel Simpan/Bagikan bawaan Android (unduhan browser standar tetap aktif saat dibuka di web).
- **Penyimpanan Lokal (Offline-First):** Data tersimpan di `localStorage` perangkat (`rekapkas_kontraktor_v1`) tanpa koneksi internet maupun database eksternal. Setiap perangkat memulai dengan ruang kerja kosong tanpa data pribadi bawaan.

## Struktur Laporan Excel (`.xlsx`)

| Sheet | Isi |
| --- | --- |
| `RINGKASAN_ARUS_KAS` | Ringkasan pemasukan (deposit), total pengeluaran efektif, dan saldo proyek |
| `REKAP_PENGELUARAN` | Rekapitulasi total pengeluaran per minggu |
| `MINGGU_1` .. `MINGGU_N` | Rincian transaksi harian yang dikelompokkan sesuai minggu berjalan |
| `DATA_SUPPLIER` | Rekap jumlah transaksi, nilai pengeluaran efektif, dan nilai Titipan DO per supplier |

## Teknologi

- **Frontend:** React, Vite, Tailwind CSS v4
- **Spreadsheet:** ExcelJS (`exceljs`)
- **Runtime Android:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`)
- **Penyimpanan:** Web `localStorage`
- **Otomatisasi Build APK:** GitHub Actions (`ubuntu-latest`, Node.js 24, Java 21 Temurin, Android SDK bawaan runner)

## Panduan Penggunaan

### 1. Instalasi di Android
1. Unduh file `app-debug.apk` dari halaman **Releases** repo ini (atau ekstrak dari artefak `rekapkas-kontraktor-apk` di tab **Actions**).
2. Instal APK pada perangkat Android. Jika muncul peringatan sumber tidak dikenal karena distribusi di luar Play Store, izinkan instalasi.
3. Buka aplikasi; pada penggunaan pertama, seluruh data dalam keadaan kosong.

### 2. Pengaturan Awal Proyek
1. Isi **nama proyek** dan sesuaikan **tanggal mulai proyek (`startDate`)** untuk pembagian otomatis `MINGGU_1`, `MINGGU_2`, dan seterusnya.
2. Tambahkan daftar **supplier** yang rutin digunakan agar pencatatan konsisten.

### 3. Mencatat Transaksi & Koreksi Nota
1. Masukkan **deposit / pemasukan** proyek bila ada dana masuk.
2. Untuk pengeluaran, gunakan alur **Draft Koreksi Nota**: periksa tanggal, nama supplier, uraian, dan nominal sebelum menyimpan ke rekap utama.
3. Aktifkan *toggle* **Titipan DO** jika transaksi tidak dihitung sebagai pengeluaran efektif proyek.
4. Gunakan **filter per minggu** pada riwayat untuk memeriksa transaksi periode tertentu.

### 4. Ekspor Laporan `.xlsx`
1. Tekan tombol **Export .xlsx**.
2. Di **Android APK**, panel **Simpan atau Bagikan File Excel** bawaan sistem akan terbuka untuk menyimpan file ke Pengelola File/Download, Google Drive, atau mengirim lewat WhatsApp.
3. Di **browser web**, file `.xlsx` terunduh otomatis seperti unduhan standar.

### 5. Catatan Data Lokal
- Data tersimpan otomatis antar-sesi maupun setelah perangkat di-*restart* tanpa perlu *backup* manual ke server.
- Data akan terhapus jika pengguna melakukan **Hapus Data / Clear Storage** atau **uninstall**.
- Saat memperbarui ke APK baru dengan tanda tangan yang sama, instal menimpa aplikasi lama tanpa *uninstall*.

## Build & Menjalankan Secara Lokal

### Prasyarat
- Node.js **>= 24** (syarat Capacitor CLI)
- npm

### Versi Web
```bash
git clone [https://github.com/Goodril/rekapkas-kontraktor.git](https://github.com/Goodril/rekapkas-kontraktor.git)
cd rekapkas-kontraktor
npm install
npm run dev
```

### Build Produksi & Sinkronisasi Android
```bash
npm run build
npx cap sync android
```

### Build APK Otomatis (GitHub Actions)
Workflow di `.github/workflows/build-apk.yml` berjalan otomatis pada setiap `push` ke branch `main` atau manual lewat **Actions → Build Android APK → Run workflow**:
1. Menyiapkan Node.js 24, Java 21 (Temurin), dan mengarahkan `android/local.properties` ke Android SDK bawaan runner.
2. Menjalankan instalasi dependensi, `npm run build`, dan `npx cap sync android`.
3. Mengompilasi `./gradlew assembleDebug` dan mengunggah `app-debug.apk` sebagai artefak `rekapkas-kontraktor-apk`.

## Keterbatasan & Rencana Pengembangan

- **Signing rilis:** Build otomatis saat ini menghasilkan `app-debug.apk`. Untuk distribusi publik jangka panjang, disarankan menggunakan *release keystore* tetap via GitHub Secrets agar pembaruan APK dapat selalu diinstal menimpa tanpa konflik tanda tangan.
- **Cadangan lintas perangkat:** Karena penyimpanan bersifat lokal, fitur impor/ekspor cadangan JSON atau sinkronisasi cloud opsional dapat ditambahkan pada pembaruan berikutnya.

## Lisensi

Dirilis di bawah lisensi [MIT](LICENSE).

## Pembuat

**Abdiel Mahardika Purnama**
- GitHub: [@Goodril](https://github.com/Goodril)
- Email: abdielmahardika85@gmail.com
