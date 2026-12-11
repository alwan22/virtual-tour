# Atlas Arcadia — React + Vite, tahap kedelapan

React mengelola seluruh UI: sidebar, video promosi YouTube, Map Lokasi,
e-brosur, peta live, audio/fullscreen/giroskop, preloader dan curtain.
Mesin panorama, hotspot, audio panorama dan sequence kamera tetap memakai
engine panorama di iframe dari origin yang sama.

## Menjalankan

Gunakan Node.js 20.19+ atau 22.12+ (Node.js 24 didukung).

```sh
npm ci
npm run dev
```

Buka http://127.0.0.1:5173/ atau jalankan **Mulai React.cmd**.
**Mulai Tur.cmd** kini meneruskan ke peluncur React yang sama.
Server Python lama tidak digunakan untuk menjalankan sumber JSX.

## Build dan pemeriksaan

```sh
npm test
npm run build
npm run verify:build
npm run preview
```

Preview tersedia di http://127.0.0.1:4173/.
Unggah **isi dist/**, termasuk folder tour/, ke hosting statis.
Tidak diperlukan server Node.js pada hosting produksi.

- dist/index.html dan dist/index.htm membuka cangkang React yang sama.
- dist/tour/index.htm adalah entry mesin untuk iframe. Jika dibuka langsung,
  entry ini meneruskan ke React dengan query dan hash tetap utuh.
- base Vite ./ mendukung hosting dalam subfolder, misalnya /arcadia-tour/.
- Deep link media-index, media-name, yaw, pitch, fov, language dan skip-loading
  tetap didukung. Nama spot yang memakai %20 tidak diubah menjadi +.
- Marker internal atlas-shell=react menghubungkan iframe dengan React;
  mode atlas-ui dari tahapan migrasi sebelumnya sudah dihapus.

## Konfigurasi dan struktur

```text
src/
  app/                        # Komposisi pengalaman, routing modal, CSS cangkang
  features/
    sidebar/                  # Navigasi dan daftar panorama
    promo-video/              # Modal YouTube dan lifecycle player
    location-map/             # Modal Map Lokasi
    brochure/                 # Galeri, zoom dan gesture
    live-map/                 # Peta live, kalibrasi dan marker
    panorama-controls/        # Audio, fullscreen dan giroskop
    preloader/                # Progress dan curtain
  shared/                     # Dialog, ikon, isolasi gesture dan utilitas modal
  tour/                       # Iframe, lifecycle dokumen dan sinkronisasi deep link
  main.jsx                    # Entry React
tour-engine/
  index.htm                   # Entry iframe dan placeholder startup
  tour-bootstrap.js           # Progress/ready awal dan gate playback
  tour-config.js              # Logo, video YouTube, peta, marketing dan brosur
  tour-base.css               # Tampilan dokumen mesin dan startup
  script.js, script_general.js # Mesin panorama dan integrasi AtlasTourBridge
  assets/, lib/, locale/, media/
  arcadia.logo.png, socialThumbnail.jpg, thumbnail.png
build/tour-engine.mjs          # Pemetaan sumber ke URL publik dan penyalinan build
scripts/verify-build.mjs       # Verifikasi byte aset dan kompatibilitas output
tests/                        # Tes regresi dan fixture kalibrasi
referensi/                    # Referensi historis, tidak disertakan dalam build
```

Pemisahan ini hanya mengubah lokasi sumber. Entry React tetap index.html;
index.htm tetap alias entry React saat development dan produksi. Mesin tetap
dimuat melalui /tour/index.htm, dengan query dan hash yang sama.

Empat stylesheet fitur berada di src/features/ bersama komponennya.
Pemetaan featureStyles di build/tour-engine.mjs menyajikan stylesheet tersebut
ke URL lama /tour/sidebar.css, /tour/live-map.css, /tour/promo-video.css dan
/tour/brochure-gallery.css. Ini diperlukan karena UI React dirender melalui
portal di dalam dokumen iframe; stylesheet halaman induk tidak menjangkaunya.
Jangan mengimpor stylesheet fitur ke cangkang sebagai pengganti pemetaan ini.

Logo dan thumbnail bersumber dari tour-engine/, dengan URL publik di root
maupun /tour/ tetap tersedia. publicDir Vite dinonaktifkan; engineEntries dan
featureStyles menentukan berkas yang disalin dan disajikan. Tambahkan berkas
entry mesin baru ke engineEntries; aset di dalam folder yang sudah terdaftar
ikut disalin. Jangan mengedit dist/ karena isinya dibuat ulang saat build.

Konfigurasi konten berada di tour-engine/tour-config.js. Kalibrasi peta berada
di src/features/live-map/live-map-model.mjs; tests/fixtures/map-calibration.json
menyimpan referensi kalibrasi sebelumnya. Skrip UI legacy yang sudah digantikan
React tetap tidak disertakan dalam sumber atau build.

## Perilaku yang dipertahankan

- Loading 0–99%, 100% saat ready, jeda 180 ms lalu curtain slide up 760 ms.
  Reduced motion, pemulihan 45 detik dan Muat ulang tetap tersedia di React.
- Video dibuka setelah curtain hidden. Volume awal 50% dan unmute;
  berakhir atau ditutup akan menghancurkan player sebelum gate sequence dilepas.
  Planet preview tetap menjadi bagian sequence. Autoplay mengikuti izin browser.
- UI tur inert selama loading, dan gesture React tidak diteruskan ke handler mesin.
  Cleanup animasi/timeout/listener tidak memicu handoff kedua di StrictMode.
- Galeri fullscreen memiliki navigasi, swipe, pinch zoom, drag, keyboard dan
  thumbnail yang disembunyikan secara default di balik tombol Halaman.
- Peta live collapsed secara default; koordinat, offset pin dan koreksi yaw tetap
  sama. Marker mengikuti spot aktual; interior dipetakan ke gedungnya, aerial
  tanpa marker. Heading melewati ±180 derajat lewat lintasan terpendek.
- Audio dan giroskop menggunakan bridge mesin. Fullscreen memakai gesture tombol
  dan fullscreenchange. Giroskop disembunyikan saat perangkat tidak mendukung.

Saat memperbarui panorama/hotspot, edit sumber mesin lalu build ulang.
Seluruh berkas di tour-engine/ tetap menjadi
sumber mesin; jangan memasukkan library engine panorama ke bundler React.

## Tes integrasi browser produksi

Pasang Chromium pengujian sekali, kemudian jalankan:

```sh
npx playwright install chromium
npm run test:e2e
```

Jika memakai Chrome yang sudah terpasang di Windows, gunakan PowerShell:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm run test:e2e
```

Runner membangun produksi dengan base /arcadia/, memverifikasi aset, lalu
menjalankan preview khusus di port 4183. Matikan proses lain pada port tersebut
sebelum pengujian. Setelah selesai, build kembali dengan npm run build untuk
menghasilkan dist/ dengan base relatif standar sebelum diunggah ke hosting.

Skenario berjalan pada Chromium lengkap dengan channel chromium (mode headless
terpadu), dengan viewport desktop, mobile portrait dan landscape. Konfigurasi
browser: https://playwright.dev/docs/browsers#chromium-new-headless-mode. Mesin panorama, media, bridge dan bundle React menggunakan berkas asli.
YouTube API/embed dan Google Maps digantikan fixture jaringan supaya hasil
berulang dan tidak memutar video eksternal selama tes. Suite memeriksa urutan
loading/promo, gate sequence, volume 50%, penutupan saat ENDED, deep link,
navigasi spot, peta live, audio, galeri, swipe mobile, dan pemulihan kegagalan.
Ini belum menggantikan pengujian Safari/iPhone, giroskop perangkat nyata,
autoplay browser, atau ketersediaan layanan eksternal di hosting sebenarnya.

Laporan tersedia melalui npm run test:e2e:report. Trace dan screenshot disimpan
saat kegagalan di test-results/; direktori hasil tes tidak dimasukkan Git.
Workflow .github/workflows/test.yml menjalankan unit test dan matriks browser
pada pull request serta push ke main. Setiap viewport berjalan dalam job terpisah
agar seluruh 30 skenario tidak berebut satu batas waktu job. Langkah browser
memiliki batas 20 menit dalam job 25 menit, menyisakan waktu untuk menyimpan
laporan kegagalan per viewport. Skenario bertahap memiliki batas total 120 detik di CI
(60 detik lokal), sedangkan assertion interaksi tetap 15 detik. Helper pembukaan
menunggu panorama ready secara eksplisit hingga batas pemulihan aplikasi
45 detik sebelum memeriksa modal. CI gagal jika ada tes flaky, walaupun retry
berhasil; seluruh assertion dan cakupan skenario dipertahankan. Reporter GitHub menerbitkan anotasi kegagalan
langsung ke check CI; trace dan screenshot tetap tersedia sebagai artefak.

## Pemulihan kegagalan

- Jika dokumen iframe belum siap dalam 30 detik atau render React gagal,
  cangkang menampilkan Muat ulang tur. Retry mempertahankan deep link terkini.
- Loading mesin yang belum selesai setelah 45 detik tetap menawarkan Muat ulang,
  termasuk saat memakai skip-loading. Reload iframe memasang ulang portal React.
- YouTube API/player yang gagal atau belum siap setelah 20 detik menawarkan
  Coba lagi video dan Lanjutkan tur. Gate sequence tetap terkunci sampai video
  selesai atau pengguna menutup/memilih melanjutkan; retry tidak melepas gate.
  Autoplay yang ditolak browser tetap memakai tombol play bawaan YouTube.
- Gambar brosur gagal atau menunggu 20 detik menawarkan Coba lagi halaman.
  Nomor halaman dipertahankan; navigasi halaman lain dan penutupan tetap tersedia.
- Peta yang lambat selama 20 detik menawarkan Coba lagi peta. Tautan Buka di
  Google Maps selalu tersedia. Event load iframe lintas domain tidak membuktikan
  isi Google Maps berhasil ditampilkan; kegagalan internal layanan tidak dapat
  diperiksa dari aplikasi. Karena itu tautan langsung tetap menjadi fallback.
