# Atlas Arcadia — React shell, sidebar dan modal, tahap ketiga

React + Vite membungkus virtual tour engine melalui iframe dari origin yang sama.
Sidebar, video promosi, Map Lokasi dan galeri e-brosur kini berupa komponen React.
Peta aktif, hotspot, audio panorama dan sequence kamera tetap dikelola mesin tur.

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
- Sidebar memakai React portal ke root khusus di dokumen iframe yang sama origin. Ini
  mempertahankan CSS, fokus modal, fullscreen, preloader dan urutan layer tur.
- Cangkang menambahkan atlas-ui=react-modals pada URL iframe. sidebar.js
  dalam mode ini hanya menyediakan kontrol panorama. Sidebar dan modal dikelola
  React tanpa membuat salinan antarmuka lama.
- Buka /tour/index.htm langsung tanpa parameter tersebut untuk sidebar lama.
  Mulai Tur.cmd dan sumber index.htm juga tetap mendukung antarmuka lama.
- Sidebar hanya menandai spot aktif setelah bridge mengonfirmasi panorama.
  Drawer mobile menutup setelah navigasi diterima, mendukung Escape, backdrop,
  pengembalian fokus dan pembatasan fokus keyboard saat terbuka.
- Listener, timer dan portal dibersihkan ketika komponen dilepas. Render ulang
  sidebar tidak mengubah src iframe atau menginisialisasi ulang player.

## Modal React

- TourExperience menghubungkan sidebar dengan PromoVideoModal dan ExploreModal.
  LocationMap dan BrochureGallery merender isi modal; dialog marketing dan
  preview opsional ikut memakai host dialog React agar fungsi menu tetap utuh.
- ModalDialog memakai dialog native dalam portal yang sama dengan panorama,
  mempertahankan top layer, fullscreen, Escape, backdrop dan pengembalian fokus.
  Root #atlas-react-ui menghentikan event UI sebelum mencapai handler body mesin.
- Preloader menyimpan AtlasTourLoadingFinished sebelum event handoff supaya
  video tetap dibuka setelah curtain selesai meskipun mount React terlambat.
- Promo tetap mengunci AtlasTourPlaybackGate. YouTube dimuat saat dibuka,
  disetel unmute dengan volume 50%, dan ditutup otomatis pada status ENDED.
  Player dihancurkan sebelum gate dilepas; callback sesi lama diabaikan.
- Galeri memakai state React untuk halaman, zoom 100–400%, thumbnail default
  tersembunyi, status loading/error dan kontrol mengambang. Gesture mendukung
  swipe, pinch zoom dan drag saat diperbesar; keyboard mendukung panah, +, -, 0.
- Langsung membuka /tour/index.htm tanpa atlas-ui mempertahankan modal lama.
  Mode atlas-ui=react-sidebar dari tahap kedua juga tetap didukung.
- Kontrol audio/fullscreen/giroskop dan live map tetap dikelola kode lama.

Player YouTube mematuhi kebijakan autoplay browser. Bila autoplay bersuara
belum diizinkan, tombol Play bawaan tetap tersedia dan gate tur tetap terkunci
sampai video ditutup atau selesai.
