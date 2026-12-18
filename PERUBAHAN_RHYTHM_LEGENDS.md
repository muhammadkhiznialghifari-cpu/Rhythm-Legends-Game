# Catatan perbaikan Rhythm Legends

Dokumen ini adalah **riwayat perubahan**. Jumlah note dan batas miss di paket lama mencatat keadaan saat paket tersebut dibuat. Untuk keadaan Song Mode saat ini, gunakan `PETA_ISOLATION.md` (700 event, batas miss 25/40/65) dan `HANDOFF_AI_SONG_MODE.md`.

## Gameplay, tampilan dan pengujian browser — 14 Desember 2026

- Kedua tombol LDM memakai status yang sama. Startup mengutamakan pilihan terbaru dan membaca format lama bila perlu. Latar tema dibangun kembali saat visual penuh diaktifkan, dan loop gambar galaksi berhenti selama LDM aktif.
- Empat alamat audio lama mengembalikan HTTP 404. Web Audio kini menghasilkan suara hit, miss, klik dan selesai secara lokal. Note terlewat memakai satu jalur feedback suara.
- Timer menggunakan waktu aktif pertandingan dan memperhitungkan pause. Input memilih note terdekat pada lane berdasarkan posisi geraknya. Ambang Perfect dan Good tetap 60 dan 110 piksel.
- Menu utama menyediakan Tutorial dan Leaderboard. Profil menampilkan checklist kelulusan Classic. Hasil solo menampilkan statistik dan akurasi. Teks panduan diperbarui dalam tiga bahasa. Lebar kartu menu disesuaikan pada layar kecil.
- Pergantian menu menghentikan input mini-game dan callback tertunda. Navigasi kembali ke mini-game menggunakan fungsi pembuka layar untuk memasang interaksinya kembali.
- Ranked memakai urutan rank, poin Immortal atau bintang, skor, lalu nama untuk penyimpanan 100 besar dan tampilan. Saat menggabungkan dua rekaman pemain, progres mengikuti timestamp terbaru dan skor terbaik dipertahankan. Konfigurasi Firebase contoh membuka papan lokal. Entri online dan aturan akses server masih memerlukan konfigurasi operasional dan pengujian layanan.
- Kegagalan menulis progres saat pertandingan selesai menghasilkan pesan di layar hasil. Tiga definisi keyframe yang ditimpa definisi lebih baru dibersihkan.

### Hasil pemeriksaan

`node --test tests/*.test.cjs` menghasilkan 61 pemeriksaan lulus. Pemeriksaan baru mencakup jeda timer, dua note pada satu lane, penurunan rank saat penggabungan data dan penyimpanan yang gagal saat pertandingan selesai.

`node tests/browser-smoke.cjs` menjalankan Edge headless dengan profil sementara dan server game pada port 8000. Pengujian terakhir lulus tanpa exception JavaScript yang terdeteksi. Pengujian mencakup pembuatan dan pergantian akun, rename, logout, hapus, Tutorial, kedua tab leaderboard, tiga bahasa, LDM pada ketiga tema dan reload. Keempat efek suara menghasilkan sampel audio dalam pengujian mesin Web Audio. Lebar kartu menu diperiksa pada viewport 390 piksel.

Classic dimainkan selama 30 detik melalui event keyboard browser, memperoleh skor, dan berakhir saat waktu habis dalam mode visual penuh. Restart, replay dan keluar juga diperiksa. PvP, Ranked, Survival dan Overclock diuji dari tombol menu hingga layar hasil. Prasyarat Ranked/Survival disiapkan pada akun percobaan. Pengujian empat mode tersebut mempercepat timer atau memicu batas miss. Perangkat sentuh fisik, kualitas suara speaker, sesi Overclock penuh dan Firebase produksi masih di luar hasil pengujian ini.

Pilihan desain yang masih terbuka mencakup toleransi hit berbasis waktu, pola PvP yang sama, sisa bintang saat promosi, kontrol kustom, volume, riwayat pertandingan, ekspor profil dan beatmap musik.

## Paket 3 — Akun dan penyimpanan lokal, 14 Desember 2026

### Perubahan

- Logout dan startup tanpa akun mengosongkan seluruh progres profil di state dan kunci cermin: rank, bintang, poin Immortal, high score, best Ranked, best Survival, all-time best serta kelulusan Classic. Logout menyimpan profil lebih dahulu. Login langsung ke akun lain juga menyimpan profil sebelumnya sebelum berpindah.
- Rename memindahkan akun, nama pada kedua leaderboard lokal, sesi aktif, dan data mini-game milik akun. Pilihan akun di modal ikut diperbarui.
- Hapus akun membersihkan profil terkait, kedua leaderboard lokal, data mini-game milik akun dan sesi. Pengaturan browser, akun lain dan data guest tetap dipertahankan.
- Penulisan rename/hapus memakai snapshot kunci lokal dan mencoba memulihkan semuanya jika ada write yang gagal. Ini perlindungan terhadap kegagalan operasi biasa, bukan transaksi database yang tahan browser ditutup mendadak. Jika browser juga menolak pemulihan, kegagalannya dicatat ke console.
- Mini-game memakai namespace `account:<username yang di-encode>`; akun bernama `guest` tidak berbagi slot guest. Rename memindahkan namespace tersebut. Pergantian akun menghentikan input mini-game dan membatalkan callback gacha lama dengan nomor generasi. Mekanik, peluang dan hadiah tidak diubah.
- Data lama `gacha_guest_*` dan `spam_guest_score` tetap di slot guest. Data bersama ini tidak otomatis diberikan ke salah satu akun karena pemilik aslinya tidak diketahui.
- Penulisan leaderboard lokal mengosongkan cache. Respons online yang sudah berjalan sebelum cache dibatalkan tidak boleh merender ulang data lama atau mengisi cache kembali.
- Bentuk data akun/leaderboard diperiksa saat dibaca. Angka profil dan papan dinormalisasi menjadi angka terbatas nonnegatif. Nama akun dengan properti bawaan objek ditangani melalui dictionary tanpa prototype; dictionary login throttle juga diperbaiki.
- Nama pada daftar akun serta podium/baris kedua leaderboard di-escape. Pemilihan akun menggunakan atribut data, bukan menyisipkan nama sebagai kode onclick.
- Pembuatan akun dan rename konsisten menolak nama yang sama tanpa membedakan kapital, panjang lebih dari 20, karakter kontrol dan karakter markup yang sudah dilarang sebelumnya.
- Penjelasan akun lokal, lokasi penyimpanan, dan cakupan rename/hapus ditulis dalam Indonesia, Inggris dan Jepang. Rename/hapus lokal tidak menyatakan entri online lama ikut diubah atau dihapus.

### Verifikasi

`node --test tests/account-storage.test.cjs tests/round-lifecycle.test.cjs`: **57 pemeriksaan lulus** (15 akun/penyimpanan dan 42 fondasi/PvP sebelumnya).

Pemeriksaan baru menjalankan fungsi asli HTML dengan storage/DOM tiruan: perpindahan profil, logout, rename dan hapus lintas papan, password salah, kegagalan penulisan dan pemulihan, namespace guest, kontainer JSON tidak valid, nama dengan properti prototype, respons online terlambat, renderer kedua tab dan callback mini-game dari akun lama. Kedua script HTML juga lolos pemeriksaan kompilasi.

Data akun browser pengguna tidak dibaca atau diubah selama pengujian. Alur modal akun versi ini belum diuji langsung di browser. Sinkronisasi dan penghapusan Firebase belum diverifikasi; entri online lama dapat tetap ada dan muncul lagi ketika data online digabung. Penanganan penyimpanan di luar rename/hapus belum seluruhnya tahan kegagalan. Pengujian tab ganda dan browser ditutup saat menulis belum dilakukan.

### Berikutnya

Prioritas selanjutnya adalah menyatukan status LDM dan pemulihan visual, lalu jalur audio. Perbaikan leaderboard online memerlukan pemeriksaan konfigurasi dan aturan server; akses tutorial, progres dan teks panduan tetap dalam daftar audit.

## Paket 2 — PvP dan input

### Perubahan

- P1 tetap memakai `combo`; P2 memiliki `combo2`. Pengali poin dihitung dari combo pemain yang melakukan hit. Note terlewat dan ghost hit mereset combo pemain terkait saja.
- Statistik tiap pertandingan menyimpan Perfect, Good, jumlah note terlewat, jumlah Ghost Hit, dan max combo masing-masing pemain. Nilai direset saat mulai/restart.
- HUD PvP menampilkan combo dan pengali kedua pemain. Hasil PvP menampilkan statistik dan akurasi masing-masing; nama pada hasil diperlakukan sebagai teks, bukan markup.
- Akurasi menggunakan `(Perfect + 0,5 × Good) / (Perfect + Good + note terlewat + Ghost Hit) × 100%`. Tanpa penilaian, tampil 0%. Penalti miss tertimbang tetap mengikuti aturan sebelumnya, terpisah dari jumlah note terlewat.
- Batas miss menentukan kekalahan PvP walaupun skor pemain yang kalah lebih tinggi. Saat waktu habis normal, skor tertinggi menentukan pemenang. Kedua pemain melampaui batas secara bersamaan menghasilkan seri.
- Keyboard dan touch menggunakan `handleGameplayKeyDown()` yang sama. Input ditahan/repeat, input di luar pertandingan, pengetikan di form, dan shortcut modifier tidak menghasilkan hit.
- Tombol panah pada lane aktif dicegah menggulir halaman. Touchcancel melepas tombol lane; touchend menunggu semua sentuhan pada lane terlepas.
- Kehilangan fokus/jendela tersembunyi membersihkan input dan mem-pause pertandingan aktif. Game dilanjutkan melalui tombol lanjut/ESC, tidak otomatis ketika fokus kembali. Pause, keluar, reset dan akhir pertandingan juga melepas input.
- Efek feedback terakhir disembunyikan saat masuk hasil agar tulisan MISS/GHOST HIT tidak menutupi statistik.

### Verifikasi

- `node --test tests/round-lifecycle.test.cjs`: 42 pemeriksaan lulus, termasuk 25 pemeriksaan fondasi sebelumnya.
- Pemeriksaan baru menguji skor P1/P2 dan bonus note, Good, ghost hit, note terlewat di mode normal/LDM, accuracy, reset statistik, input ulang/form/modifier, touchcancel, kehilangan fokus, hasil serta pemenang batas miss.
- Uji langsung melalui `http://127.0.0.1:8000/` pada browser: alur Multiplayer → DEBUT → 30 detik → 20 miss → mulai; HUD kedua combo tampil, keyboard merespons, pause/lanjut bekerja dan dua panel statistik muncul pada hasil.
- Setelah perbaikan pemenang, uji browser mengakhiri PvP karena P1 melampaui miss. Skor keduanya 0, P1 21 miss dan P2 5 miss; hasil menampilkan “Pemain 2 MENANG!” dengan statistik yang terpisah dan tanpa overlay feedback.
- Sentuhan diuji secara terisolasi; belum dilakukan pengujian pada perangkat touchscreen fisik. Pemeriksaan browser langsung menggunakan LDM dan viewport desktop. Mode normal tercakup pemeriksaan fungsi, belum pemeriksaan tampilan lengkap pada semua tema/bahasa.

### Paket berikutnya

Perbaikan akun/penyimpanan, konflik indikator LDM dan audio, leaderboard serta akses tutorial/progres masih mengikuti rencana. Tidak ada migrasi data akun dalam paket PvP ini.

## Paket 1 — Fondasi pertandingan, 14 Desember 2026

File utama yang diedit: `RHYTHM LEGENDS.HTML`.

### Perubahan

- `endGame()` hanya menerima pertandingan aktif dan alasan selesai normal atau batas miss. Hadiah, penalti dan penyimpanan tidak diproses ulang setelah pertandingan berakhir.
- Kelulusan Classic hanya dicatat saat selesai normal, memperoleh skor, dan memiliki akun aktif. Nama difficulty lama masih diterima oleh pemeriksaan unlock yang sudah ada.
- ID sesi membedakan pertandingan lama dan baru. Callback mulai, timer, spawn dan note memeriksa sesi agar tidak melanjutkan pekerjaan pertandingan sebelumnya.
- `stopGameplayActivity()` menjadi tempat pembersihan timer, spawn, transisi awal, input tertahan, update HUD tertunda dan semua note. Dipakai ketika mulai, selesai, restart dan keluar.
- Note normal dan LDM menyimpan ID animation frame terbaru serta membatalkannya ketika dihapus. Callback juga berhenti jika note sudah terlepas atau sesi berubah.
- Satu pemanggilan start timer menggantikan interval sebelumnya. Permintaan mulai berulang ditahan selama loading atau gameplay.
- Main Lagi memeriksa ulang syarat unlock, difficulty yang tersedia pada rank terkini, jumlah lane, durasi dan batas miss Ranked. Difficulty yang tidak tersedia mengembalikan pemain ke halaman Ranked.
- Reset rank kini mereset rank, bintang dan poin Immortal profil aktif. Akun, rekor skor, kelulusan Classic, data mini-game dan pengaturan tetap disimpan. Konfirmasi menjelaskan cakupannya dalam tiga bahasa.
- Rekor baru ditampilkan terpisah dari penyebab pertandingan berakhir sehingga pesan gagal tidak tertutup. Variabel HTML hasil pertandingan kini dideklarasikan lokal.
- Exit di luar pertandingan aktif diabaikan sehingga penalti keluar tidak diproses ulang.

### Verifikasi

Jalankan dari folder ini:

```powershell
node --test tests/round-lifecycle.test.cjs
```

25 pemeriksaan lulus saat paket diselesaikan. Pemeriksaan mengeksekusi fungsi dari file HTML, menggunakan DOM, timer, penyimpanan dan audio tiruan. Tidak mengakses data browser atau Firebase pengguna.

Cakupan: kompilasi kedua script; Classic menang/kalah/tanpa skor/tanpa akun; hadiah Ranked dan Immortal satu kali; penalti Mythic; pembersihan note normal/LDM; sesi kedaluwarsa; replay setelah promosi; validasi unlock; loading ganda; callback transisi terlambat; timer; restart; exit; reset progres dan pembatalannya.

### Uji manual sebelum paket berikutnya

1. Buka file utama di browser dan coba Classic sampai selesai serta sampai kalah. Cocokkan hasil dengan progres unlock.
2. Coba pause, restart, keluar dan Main Lagi. Pastikan note muncul, timer berjalan sekali dan input masih merespons.
3. Coba Ranked, khususnya Main Lagi setelah naik rank. Difficulty yang tidak tersedia harus kembali ke pilihan Ranked.
4. Ulangi alur note pada mode normal dan LDM.
5. Periksa konfirmasi reset progres. Pengujian otomatis memastikan data lain dipertahankan; menjalankan reset nyata tetap merupakan pilihan pengguna.

### Batas dan pekerjaan berikutnya

- Tampilan dan interaksi browser penuh belum diuji dalam sesi ini; browser sesi menolak URL file lokal pada audit sebelumnya.
- Kelulusan lama yang dahulu tercatat akibat kalah tetap dipertahankan karena data tidak menyimpan bukti hasil tiap pertandingan untuk membedakannya.
- Perbaikan akun, rename/delete lintas papan, combo PvP, input saat kehilangan fokus, konflik indikator LDM, audio, leaderboard online dan tambahan menu/statistik masih mengikuti daftar audit. Paket ini tidak menyatakan seluruh 35 temuan selesai.
- Aturan hadiah, sisa bintang saat promosi, pola acak, desain tema dan struktur satu file tetap mengikuti versi awal.
# Song Mode Isolation (beta)

## Penambahan kepadatan dan interupsi audio

Jumlah event naik dari 440 menjadi 559 (sekitar 27%). Bagian sedang mendapat ketukan selingan dan bagian cepat mendapat lebih banyak pasangan. Bagian lambat, kecepatan jatuh, batas 14 bagian, jeda, dan penutup kosong dipertahankan. `PETA_ISOLATION.md` mencatat jumlah baru per bagian.

Saat audio engine terhenti, frame dan input Song Mode sekarang memulihkan keadaan pause. Penolakan resume ditangani dan callback memeriksa sesi sebelum memengaruhi ronde. Rules diperbarui. Analisis ikon dan usulan tiga lagu disimpan di `RENCANA_LAGU_DAN_IKON.md`, tanpa menerapkan perubahan ikon/menu.

Resume kini menunggu promise audio berhasil sebelum membuat source dan menjalankan gerak/input kembali. Token permintaan membatalkan callback lama setelah pause/restart/exit. Ini mengatasi kondisi ketika frame sempat menjeda ulang sebelum proses resume selesai. Sebanyak 68 pemeriksaan unit lulus. Tes browser Song Mode meliputi interupsi audio nyata melalui suspend, penolakan resume yang disimulasikan, percobaan ulang, sentuh dua jari, dan lifecycle ronde.

## Penerapan 14 bagian pilihan pengguna

Profil aktif mengikuti tabel pengguna dari 00:00 hingga penutup sekitar 03:19,24. Chart menjadi 440 event dengan travel ekuivalen 2,4/1,8/1,2 detik untuk lambat/sedang/cepat. Rapat-jeda dan rangkaian-jeda memakai siklus yang tercatat pada `PETA_ISOLATION.md`. Kecepatan diintegrasikan sepanjang waktu sehingga posisi note tidak meloncat di batas bagian. Jarak dasar 1,2/0,6/0,3 detik. Tidak ada note dari 03:17 sampai audio berakhir. Indikator menunjukkan kecepatan aktif. Rules diperbarui dalam tiga bahasa.

66 pemeriksaan unit lulus, termasuk batas 14 bagian, jarak dan jeda, pengacakan lane serta simulasi seluruh 440 event tepat waktu. Pemeriksaan browser Song Mode juga lulus untuk keyboard, emulasi sentuh dua titik, pause/restart/replay, pilihan miss dan ukuran layar. Nilai detik kecepatan serta panjang rangkaian/jeda dipilih saat implementasi, sementara rentang dan kategori berasal dari pengguna. Ketepatan musikal penuh melalui pendengaran perangkat fisik belum dinyatakan terverifikasi.

## Rules, layar kecil, dan handoff AI

Rules menampilkan aturan Song Mode dalam tiga bahasa, termasuk batas miss 10/25/40, pasangan note, waktu hit, penalti, pengacakan lane, pause dan restart. `responsive-game.css` membuat lane dan HUD menyesuaikan lebar layar. Server lokal kini mengirim MIME CSS/JS/audio yang sesuai agar stylesheet benar-benar diterapkan browser.

Pemeriksaan lane dan HUD lolos pada 320×568, 390×844, 768×1024, 844×390 dan 1366×768 untuk semua mode ritme. Pasangan note lolos melalui emulasi sentuh dua titik di browser. Ini belum pengujian seluruh perangkat fisik. `HANDOFF_AI_SONG_MODE.md` memuat keputusan pengguna, kode terkait, rumus waktu, batas analisis musik, dan pekerjaan sinkronisasi berikutnya. Catatan versi lama di bawah tidak menggantikan perilaku terbaru.

Menu Song Mode memuat aset Opus dan membuat chart deterministik dari kenaikan energi audio. Chart ini mengikuti onset, belum dikurasi musikal secara manual. Lane A/D/J/L tetap, Perfect 60 ms, Good 140 ms, lead-in 2 detik, tanpa kegagalan karena batas miss. Pemutaran dan posisi note memakai clock Web Audio; pause menyimpan offset, restart memulai dari nol, cleanup menghentikan audio. Mode arcade tetap memakai jalur lamanya. Pemuatan audio menampilkan pesan kegagalan dan dapat dicoba ulang.

61 pemeriksaan unit lulus. Browser memverifikasi decode, chart, play, pause/resume, restart, akhir lagu dipercepat, replay dan exit. Tes akhir dipercepat memverifikasi lifecycle, bukan ketepatan musikal seluruh lagu. Pemeriksaan perangkat fisik dan kalibrasi dengar masih diperlukan; chart otomatis ditandai beta pada menu.

