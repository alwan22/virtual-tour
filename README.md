# Atlas Arcadia — React shell, tahap pertama

React + Vite membungkus virtual tour 3DVista melalui iframe dari origin yang sama.
Sidebar, peta aktif, video YouTube, galeri brosur, hotspot, audio, dan sequence
kamera masih sepenuhnya dikelola mesin lama di dalam iframe.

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

Tahap ini tidak memindahkan antarmuka ke React dan tidak memuat library panorama engine
melalui bundler. Iframe dipertahankan saat React melakukan render ulang.
Migrasi sidebar/modal dan penghubung perintah React–mesin menjadi tahap berikutnya.
