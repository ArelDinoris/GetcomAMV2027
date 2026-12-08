# Commitment Board — Astra Mitra Ventura 2027 (Realtime)

Papan komitmen tanda tangan digital yang **realtime**: peserta tanda tangan dari HP masing-masing,
dan tanda tangannya muncul di layar utama (TV) dalam ±2 detik.

## Isi proyek

```
commitment-board-amv-2027/
├── index.html      ← papan komitmen (layar TV & HP peserta)
├── qr.html         ← halaman QR code besar untuk peserta (buka di /qr)
├── qrcode.js       ← pembuat QR code (lisensi MIT)
├── vercel.json     ← pengaturan Vercel
├── api/
│   ├── board.js    ← API simpan & ambil tanda tangan
│   ├── reset.js    ← halaman kosongkan papan (opsional, butuh password)
│   └── _redis.js   ← penghubung ke database Upstash Redis
└── README.md
```

Tidak perlu `npm install` atau build command.

---

## A. Upload ke GitHub

> Jika sebelumnya sudah membuat repository `commitment-board-amv-2027`, pakai repository yang sama.
> File yang sudah ada akan tergantikan.

1. Ekstrak file ZIP proyek di komputer Anda.
2. Buka repository di <https://github.com> → klik **Add file** → **Upload files**
   (atau link **uploading an existing file** bila repository masih kosong).
3. Buka folder hasil ekstrak, **pilih semua isinya** (termasuk folder `api`), lalu seret ke halaman GitHub.
   - Pastikan `index.html` berada di folder paling atas repository, dan folder `api` ikut terupload.
4. Klik **Commit changes**.

## B. Hubungkan ke Vercel

> Lewati bagian ini jika proyek sudah pernah di-import ke Vercel — Vercel otomatis deploy ulang setiap ada commit baru.

1. Buka <https://vercel.com> → **Continue with GitHub**.
2. **Add New…** → **Project** → pilih repository `commitment-board-amv-2027` → **Import**.
   - Jika tidak muncul, klik **Adjust GitHub App Permissions** dan beri akses ke repository tersebut.
3. Biarkan **Framework Preset: Other** dan pengaturan lain default → **Deploy**.

## C. Sambungkan database (wajib agar realtime)

1. Di dashboard Vercel, buka proyek `commitment-board-amv-2027` → tab **Storage**.
2. Klik **Create Database** (atau **Connect Database**) → pilih **Upstash** → **Upstash for Redis** → lanjutkan.
3. Pilih paket **Free** dan region terdekat (misalnya **Singapore**) → buat database.
4. Saat ditanya, sambungkan database ke proyek `commitment-board-amv-2027` untuk semua environment
   (Production, Preview, Development). Biarkan nama variabel bawaan (tanpa awalan khusus).
5. **Deploy ulang** agar database terbaca: tab **Deployments** → deployment paling atas → menu **⋯** → **Redeploy**.

Cek berhasil: buka link situs Anda. Di pojok kanan bawah akan muncul tanda kecil **● Live**.
Jika muncul **"Mode lokal — database belum terhubung"**, ulangi langkah C (terutama Redeploy).

## D. (Opsional) Aktifkan tombol kosongkan papan

Berguna untuk menghapus tanda tangan percobaan setelah gladi.

1. Vercel → proyek → **Settings** → **Environment Variables**.
2. Tambahkan **Key** `RESET_PASSWORD` dengan **Value** password pilihan Anda → **Save**.
3. **Redeploy** (seperti langkah C.5).
4. Untuk mengosongkan papan: buka `https://ALAMAT-ANDA.vercel.app/api/reset`, masukkan password, klik tombol.
   Semua layar yang terbuka ikut kosong dalam beberapa detik.

---

## Saat acara

| Kebutuhan | Caranya |
|---|---|
| Layar utama (TV) | Buka `https://ALAMAT-ANDA.vercel.app` di laptop yang tersambung ke TV, lalu tekan **F11** (Mac: **Ctrl + Cmd + F**). |
| Peserta tanda tangan | Peserta scan QR / buka link yang sama di HP → klik namanya → tanda tangan → **Simpan**. |
| Menampilkan QR code | Buka `https://ALAMAT-ANDA.vercel.app/qr` di layar kedua, atau screenshot/cetak halaman itu. Link juga bisa dibagikan lewat WhatsApp. |
| Tanda tangan salah | Klik kotak nama tersebut lalu tanda tangan ulang. Peserta akan melihat peringatan bahwa tanda tangan lama akan diganti. |
| Menghapus satu tanda tangan | Hanya bisa dari laptop/layar besar: klik kotak → **Hapus TTD** (klik dua kali). Tombol hapus disembunyikan di HP. |

### Arti tanda di pojok kanan bawah

- **● Live** (hijau, samar): tersambung, semua tanda tangan tersinkron.
- **Koneksi terputus — mencoba lagi…** (kuning): internet putus sebentar; papan otomatis tersambung lagi. Tanda tangan yang sudah tersimpan tidak hilang.
- **Mode lokal — database belum terhubung**: langkah C belum selesai; tanda tangan hanya tersimpan di perangkat itu.

### Catatan penting

- **Siapa pun yang punya link bisa tanda tangan** di kotak mana pun. Bagikan link hanya ke peserta acara.
- **Ubah daftar nama sebelum acara.** Daftar nama ada di `index.html` bagian `const NAMES = [ ... ]`
  (edit langsung di GitHub dengan ikon pensil → **Commit changes**). Tanda tangan disimpan berdasarkan
  *posisi* kotak, jadi jika urutan/posisi nama diubah setelah ada tanda tangan, kosongkan papan dulu (langkah D).
- **Tutup tab papan setelah acara selesai.** Layar yang terbuka mengecek data tiap 2 detik dan memakai kuota gratis
  Upstash (500 ribu perintah per bulan — sangat cukup untuk acara, tapi jangan dibiarkan terbuka berminggu-minggu).
- Membuka `index.html` langsung dari komputer (tanpa Vercel) tetap bisa dipakai, tetapi dalam mode lokal tanpa sinkronisasi.
