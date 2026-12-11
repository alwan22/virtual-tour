# Atlas Arcadia — React + Vite, tahap keenam

React mengelola seluruh UI: sidebar, video promosi YouTube, Map Lokasi,
e-brosur, peta live, audio/fullscreen/giroskop, preloader dan curtain.
Mesin panorama, hotspot, audio panorama dan sequence kamera tetap memakai
3DVista di iframe dari origin yang sama.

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

- tour-config.js: logo, sumber YouTube, URL peta, kontak marketing dan halaman brosur.
- tour-bootstrap.js: mencatat progres/ready mesin sejak awal, menyerahkan dokumen
  ke React dan menangani entry langsung. Tidak merender UI atau membuka video.
- index.htm: container mesin dan placeholder startup. Curtain putih mencegah
  kilatan panorama; sentinel promo menjaga gate awal sampai dialog React committed.
- src/: seluruh komponen UI, penghubung URL dan pembaca AtlasTourBridge.
- sidebar.css, live-map.css, promo-video.css, brochure-gallery.css dan tour-base.css:
  stylesheet yang masih digunakan komponen React di dalam iframe.
- build/legacy-tour.mjs: server aset mesin mentah saat development dan penyalinan
  aset ke dist/tour/ saat build. Tambahkan aset root baru ke legacyEntries.
- scripts/verify-build.mjs: membandingkan seluruh aset mesin dan memastikan
  skrip renderer UI yang telah dihapus tidak ikut ke hasil build.
- tests/: deep link, bootstrap, lifecycle, urutan loading/video, galeri, peta dan kontrol.

Lima renderer UI lama (sidebar, peta live, promo, galeri dan preloader) telah
dihapus dari sumber dan build. Markup dialog/peta duplikat dan mode migrasi lama
juga dihapus. Data kalibrasi peta kini berada di src/live-map-model.mjs;
tests/fixtures/map-calibration.json menyimpan referensi kalibrasi sebelumnya.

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
script.js, script_general.js, lib/, media/, assets/ dan locale/ tetap menjadi
sumber mesin; jangan memasukkan library 3DVista ke bundler React.
