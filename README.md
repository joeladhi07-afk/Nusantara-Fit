# 🥗 NusantaraFit — Diet & Olahraga ala Indonesia

Aplikasi mobile (Android & iOS) untuk program diet dengan **resep sehat khas Nusantara** dan **program olahraga lengkap**. Dibangun dengan Expo (React Native) + TypeScript. Semua data tersimpan di HP pengguna (offline-first).

## ✨ Fitur

| Fitur | Isi |
|---|---|
| **Profil & kalkulator** | BMI (standar Asia-Pasifik), BMR Mifflin-St Jeor, TDEE, target kalori aman (min. 1200/1500 kkal), target makro, target air minum, perkiraan waktu capai target |
| **Resep Nusantara** | 39 resep diet dari 7 wilayah (Sumatra, Jawa, Bali & Nusa Tenggara, Kalimantan, Sulawesi, Maluku & Papua, Nasional). Gizi per porsi, bahan takaran rumah tangga, langkah, tips diet, estimasi biaya (Rp). Filter waktu makan, daerah, kalori, tag (tinggi protein, tanpa santan, hemat, ramah diabetes, dll), favorit |
| **Rencana makan otomatis** | Menu 7 hari menyesuaikan target kalori, porsi otomatis, estimasi biaya mingguan, **daftar belanja** dengan centang |
| **Database makanan** | 99 makanan/minuman umum Indonesia (nasi padang, bakso, gorengan, kopi susu gula aren, dll) untuk catat cepat + input manual |
| **Program olahraga** | 7 program (pemula s.d. lanjut): Mulai Bergerak, Bakar Lemak di Rumah (HIIT), Kuat dengan Dumbbell, Jalan ke Lari 5K, Lentur & Rileks, Otot Inti & Bokong, Atletik Lanjut. Jadwal 7 hari, pemanasan/inti/pendinginan, progresi mingguan + minggu deload |
| **Pustaka gerakan** | 59 gerakan dengan instruksi, tips, kesalahan umum, variasi mudah/sulit, nilai MET |
| **Pemutar latihan** | Timer per gerakan & istirahat, hitung repetisi/set, getar (haptic), kalori terbakar berbasis MET × berat badan |
| **Jurnal harian** | Catat makan per waktu makan, air minum, aktivitas cepat (jalan, jogging, sepeda, senam…), berat badan + grafik |
| **Beranda** | Cincin kalori sisa, makro, air, streak, latihan hari ini, saran menu (catat 1 ketuk), rangkuman 7 hari, tips harian |
| **🌙 Mode Puasa Ramadan** | Jadwal imsak/subuh/berbuka/isya offline untuk 35 kota (metode Kemenag), hitung mundur, waktu makan Sahur · Takjil · Berbuka · Setelah Tarawih (35/10/35/20% kalori), 10 menu sahur & takjil sehat, 12 jajanan khas Ramadan, tips hidrasi 2-4-2 |
| **Catat 1 ketuk** | Tombol "+ Catat" di saran menu, "↺ Ulangi kemarin" per waktu makan, daftar "⭐ Sering dicatat" |
| **Lingkar pinggang** | Pencatatan & status obesitas sentral (> 90 cm pria / > 80 cm wanita) |
| **Pengaman kesehatan** | Tanpa defisit kalori untuk usia < 18, BMI < 18,5, hamil, menyusui, riwayat gangguan makan; target berat ≥ BMI 18,5; laju dibatasi; peringatan diabetes/jantung/ginjal |
| **Database makanan** | 290 makanan: menu warung & Padang, angkringan, makanan daerah dari Aceh sampai Papua, bahan dasar ber-satuan rumah tangga, minuman kekinian; pencarian dengan nama lain (nasgor, migor, kopsus) |
| **⭐ Makanan saya** | Simpan, ubah, dan hapus makanan sendiri (porsi, kategori, gizi); ikut tampil di pencarian dan ikut dicadangkan |
| **🎬 Video referensi** | Tiap resep punya tombol video cara memasak, tiap gerakan punya tutorial teknik & kesalahan umum, tab Olahraga › Video berisi latihan ikut-video (senam, HIIT, yoga, senam duduk). Membuka pencarian YouTube, jadi tidak ada tautan mati |
| **✨ Tampilan** | Beranda baru dengan header gradasi & cincin kalori, aksi cepat, gelas air yang bisa diketuk, getaran halus (haptic), notifikasi singkat "tercatat ✓", tombol lebih besar & label aksesibilitas |
| **🔔 Pengingat** | Notifikasi lokal: catat makan (hanya bila belum dicatat), minum air, hari latihan program, timbang mingguan, sahur & berbuka sesuai kota, cadangan data; ketuk notifikasi langsung membuka layar terkait |
| **Cadangan data** | Ekspor ke file `.json` (bagikan ke WhatsApp/Drive) dan pulihkan dari file, dengan validasi isi |
| **Menu sesuai budget** | Anggaran harian Rp25 rb–75 rb, rencana makan menyesuaikan dan menampilkan rata-rata biaya |

## 🚀 Menjalankan

> Butuh **Node.js ≥ 22.13** (Expo SDK 58). Di PC ini Node 24 terpasang tanpa admin di `%LOCALAPPDATA%\nodejs-24`. Karena PATH sistem (Node 20) didahulukan Windows, aktifkan dulu di setiap terminal baru:
>
> ```powershell
> . .\scripts\node24.ps1
> ```

```powershell
npm install
npx expo start        # scan QR dengan aplikasi Expo Go di HP (HP & PC harus satu Wi-Fi)
npm run tunnel        # alternatif bila HP tidak bisa terhubung (lewat internet, pakai ngrok)
npx expo start --web  # coba di browser
npm run typecheck     # cek TypeScript
```

### Build APK (Android)

```powershell
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview   # hasil: file .apk siap pasang
```

## 🗂️ Struktur

```
src/
  app/                 # layar (Expo Router, berbasis file)
    (tabs)/            # Beranda, Resep, Olahraga, Jurnal, Profil
    resep/[id].tsx     # detail resep
    program/[id].tsx   # detail program & jadwal mingguan
    gerakan/[id].tsx   # detail gerakan
    latihan.tsx        # pemutar latihan + timer
    rencana-makan.tsx  # menu 7 hari + daftar belanja
    tambah-makanan.tsx # catat makanan
    onboarding.tsx     # profil & target
  data/                # recipes, foods, exercises, programs
  lib/                 # kalkulasi gizi, rencana makan, progresi latihan
  components/          # komponen UI
  store.ts             # state (zustand + AsyncStorage)
  types.ts             # kontrak data
```

## 🤖 Tim agent (Claude Code)

Definisi di `.claude/agents/`:

| Agent | Peran |
|---|---|
| `ahli-gizi` | Menulis/meninjau resep, database kalori, akurasi gizi |
| `pelatih-fitness` | Gerakan, program, MET, keselamatan |
| `frontend-dev` | Layar, komponen, state, routing |
| `qa-tester` | Uji alur di browser/HP, laporkan bug |
| `devops-github` | Git, GitHub, build EAS |

MCP di `.mcp.json`: **GitHub** (butuh env `GITHUB_PERSONAL_ACCESS_TOKEN`), **Playwright** (uji UI otomatis), **Context7** (dokumentasi library terbaru). Plugin resmi **Expo** aktif di `.claude/settings.json`.

## 💡 Saran pengembangan berikutnya

Analisis kompetitor lengkap: [docs/riset-kompetitor.md](docs/riset-kompetitor.md).

1. **Olahraga adaptif**: profil keluhan (lutut, punggung, hamil, lansia) → gerakan diganti otomatis; cek rasa berat setelah sesi.
2. **Pengingat (notifikasi)**: minum air, waktu makan, jadwal latihan (`expo-notifications`).
3. **Scan barcode** produk kemasan Indonesia & label gizi.
4. **Foto & ilustrasi/GIF gerakan** agar teknik lebih jelas.
5. **Sinkronisasi cloud & login** (mis. Supabase) agar data tidak hilang saat ganti HP.
6. **Integrasi Health Connect / Apple Health** untuk langkah kaki & detak jantung.
7. **Preferensi diet**: alergi, vegetarian, halal, budget harian; menu menyesuaikan.
8. **Komunitas & tantangan** 30 hari, lencana pencapaian.
9. **Konsultasi ahli gizi** (fitur premium).
10. **Dark mode** dan dukungan Bahasa Inggris.

## ⚠️ Disclaimer

Aplikasi ini bukan pengganti saran medis. Nilai gizi adalah estimasi (acuan TKPI/USDA). Konsultasikan dengan dokter/ahli gizi bila hamil, menyusui, atau memiliki kondisi kesehatan tertentu.
