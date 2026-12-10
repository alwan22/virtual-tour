# Atlas Arcadia — React shell dan sidebar, tahap kedua

React + Vite membungkus virtual tour engine melalui iframe dari origin yang sama.
Sidebar kini berupa komponen React. Peta aktif, video YouTube, galeri brosur,
hotspot, audio, dan sequence kamera tetap dikelola mesin tur di dalam iframe.

## Menjalankan

Gunakan Node.js 20.19+ atau 22.12+ (Node.js 24 juga didukung).

```sh
npm ci
npm run dev
```

Buka http://127.0.0.1:5173/ atau jalankan **Mulai React.cmd**.
Rute /tour/index.htm adalah tur langsung tanpa cangkang React.
Berkas sumber index.htm dan peluncur Mulai Tur.cmd tetap tersedia sebagai versi lama.

## Build dan pemeriksaan

```sh
npm test
npm run build
npm run verify:build
npm run preview
```

Pratinjau build tersedia di http://127.0.0.1:4173/.
Unggah **isi folder dist/** ke hosting, termasuk subfolder tour/.
Tidak diperlukan server Node.js pada hosting produksi.

- dist/index.html dan dist/index.htm membuka cangkang React yang sama.
- dist/tour/index.htm memuat mesin lama, dengan semua aset dan path relatifnya.
- base Vite menggunakan ./ agar build bisa dipasang di subfolder seperti /arcadia-tour/.
- Query dan hash awal diteruskan ke tur, termasuk media-index, yaw, pitch, fov,
  language, dan skip-loading.
- Perubahan hash dari mesin diteruskan ke URL cangkang tanpa memuat ulang iframe.
- Fullscreen, audio YouTube, giroskop, clipboard, picture-in-picture dan WebXR
  tetap diberi izin pada iframe, sesuai dukungan browser.

## Struktur

- src/: komponen React dan penghubung URL iframe.
- build/legacy-tour.mjs: menyajikan mesin asli tanpa transformasi Vite saat
  development, lalu menyalinnya ke dist/tour/ saat build.
- scripts/verify-build.mjs: membandingkan seluruh aset mesin dengan hasil build.
- tests/: pemeriksaan deep link, lifecycle listener, dan penyajian aset.
- index.htm, script.js, script_general.js, lib/, media/, assets/, locale/:
  sumber mesin yang dipertahankan.

Saat memperbarui panorama atau hotspot, edit sumber mesin seperti biasa dan
jalankan build ulang. Jika menambahkan berkas JavaScript/CSS mesin baru pada
root proyek, tambahkan juga namanya ke legacyEntries di build/legacy-tour.mjs.
Folder media, assets, lib, dan locale disalin seluruhnya secara otomatis.

## Sidebar React

- src/TourSidebar.jsx mengelola drawer, accordion, daftar spot, status aktif,
  logo dan tombol Jelajahi, Map Lokasi, E-Brosur, serta Hubungi Marketing.
- src/tour-sidebar.mjs membaca AtlasTourManifest/AtlasTourBridge dan mengikuti
  event mesin serta polling ringan untuk perpindahan melalui hotspot.
- Sidebar memakai React portal ke body dokumen iframe yang sama origin. Ini
  mempertahankan CSS, fokus modal, fullscreen, preloader dan urutan layer tur.
- Cangkang menambahkan atlas-ui=react-sidebar pada URL iframe. sidebar.js
  dalam mode ini hanya menyediakan dialog dan kontrol panorama, tanpa membuat
  sidebar kedua. AtlasSidebarUI.open(kind) dipanggil React untuk membuka dialog.
- Buka /tour/index.htm langsung tanpa parameter tersebut untuk sidebar lama.
  Mulai Tur.cmd dan sumber index.htm juga tetap mendukung antarmuka lama.
- Sidebar hanya menandai spot aktif setelah bridge mengonfirmasi panorama.
  Drawer mobile menutup setelah navigasi diterima, mendukung Escape, backdrop,
  pengembalian fokus dan pembatasan fokus keyboard saat terbuka.
- Listener, timer dan portal dibersihkan ketika komponen dilepas. Render ulang
  sidebar tidak mengubah src iframe atau menginisialisasi ulang player.

Dialog, kontrol audio/fullscreen/giroskop dan live map tetap dikelola kode lama.
Pemindahan dialog ke React dapat dilakukan sebagai tahap selanjutnya.
