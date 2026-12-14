# Audit RHYTHM LEGENDS.HTML

> Temuan di bawah mendokumentasikan versi awal. Lihat `PERUBAHAN_RHYTHM_LEGENDS.md` untuk status perbaikan fondasi pertandingan, PvP, akun lokal, LDM/audio, navigasi, timer, penilaian note, leaderboard dan hasil pengujian browser. Integrasi online dan keputusan desain kompetitif masih terbuka.

Tanggal: 14 Desember 2026. Sumber: `RHYTHM LEGENDS.HTML`, 1.004.883 byte, 18.066 baris saat diperiksa.

Audit ini menelusuri kode dan hubungan sistem dengan antarmuka. File game tidak diubah. Dua blok JavaScript lolos pemeriksaan sintaks menggunakan Node. Beberapa fungsi dijalankan terisolasi dengan penyimpanan, DOM, dan penjadwal tiruan; hasil ini bukan pengujian browser penuh. Browser sesi ini menolak URL file lokal sehingga posisi, keterbacaan, dan kelancaran visual belum diverifikasi langsung. Konfigurasi dan aturan akses Firebase pada server tidak diperiksa.

## Gambaran struktur

- Sekitar 8.705 baris CSS utama, lalu HTML antarmuka dan JavaScript utama mulai baris 9042. Ditemukan 207 deklarasi fungsi, termasuk fungsi bersarang dan cadangan.
- Delapan pilihan di menu utama: Classic, Ranked, Survival, Overclock, PvP, Rules, Gacha Games, Spam Mode.
- Classic: pilihan jumlah tombol, durasi, kesulitan, batas miss, konfirmasi, loading, gameplay, hasil.
- Ranked: syarat akun dan penyelesaian Classic pada menu, kesulitan sesuai rank, 60 detik, bintang/poin dan penalti Mythic.
- Survival: syarat akun dan penyelesaian Classic pada menu, waktu tanpa batas, tempo bertahap, batas miss sesuai tombol.
- Overclock: empat tombol, 5 atau 10 menit, tempo meningkat dan tanpa batas miss.
- PvP: dua orang pada satu perangkat; P1 A/D, P2 panah kiri/kanan.
- Tema Nebula/Cyberpunk/Fantasy, mode LDM, tiga bahasa, tutorial, akun lokal, leaderboard lokal dan jalur integrasi Firebase.

## Fitur yang ada di kode dan keterhubungannya ke tampilan

| Fitur | Kondisi berdasarkan kode | Lokasi |
| --- | --- | --- |
| Leaderboard ranked dan survival | Renderer dan tab ada. Akses langsung yang terlihat di kode adalah tombol pada hasil pertandingan; menu utama tidak menyediakan tombol leaderboard. | 12202, 15365, 17372 |
| Tutorial | Ada enam langkah; dipanggil otomatis setelah login pertama akun. Tidak ada tombol untuk membuka ulang tutorial. | 14706, 17708–17833 |
| Progres membuka mode | `completedDiffs` disimpan; kebutuhan yang belum selesai muncul melalui pesan mode terkunci. Belum ada panel checklist kelulusan yang menetap. | 14516, 15018–15063 |
| Akun Google/cloud | Ada variabel `firebaseAuth`, `firebaseDb`, `currentUser`, `authResolve`, tetapi belum tersambung ke alur autentikasi cloud. Akun aktif berasal dari `rl_accounts`. | 9166–9169, 14476–14481 |
| Pool audio | `_initSFXPools()` dan `unlockAudio()` ada, tetapi `unlockAudio()` tidak ditemukan pemanggilnya. SFX memakai jalur fallback. | 10900–10933 |
| LDM | Dua implementasi toggle dan dua sumber status. Indikator versi lama membaca status yang tidak diperbarui toggle aktif. | 10359, 10675, 15535–15625 |
| Statistik hasil terperinci | Score dan progres rank ada. Belum ada penghitung Perfect/Good terpisah, accuracy, atau max combo pertandingan. | 10935–10958, 17332–17354 |
| Hall of Fame | Tersambung dari halaman Ranked. Isinya katalog rank, bukan rekaman pemenang pertandingan. | 11877, 11904 |
| Riwayat pertandingan | Panel bernama History Best Score menampilkan rekor agregat, belum menyimpan riwayat tiap pertandingan. | 15310 dan seterusnya |
| Sentuhan mobile | Ada listener touchstart/touchend pada lane. Penanganan touchcancel belum ada. | 16454–16474 |

## Temuan prioritas tinggi

### A01 — Reset rank menghapus seluruh penyimpanan origin

Lokasi: 17581–17586. `localStorage.clear()` menghapus semua kunci pada origin itu, termasuk akun, rekor, preferensi dan data mini-game. Pesan konfirmasi hanya menyebut progres rank dan skor. Ruang lingkup reset dan teks konfirmasinya perlu disamakan; reset sebaiknya menarget data yang memang dipilih.

### A02 — Classic yang kalah tetap dihitung lulus

Lokasi: 17308–17319. Kondisi pencatatan hanya `mode === 'classic' && score1 > 0`, tanpa mensyaratkan `reasonKey === 'finished'`. Uji terisolasi: Classic EXPERT dengan skor 1.000, lalu `endGame('limitMiss')`, menghasilkan `completedDiffs = ['EXPERT']`. Pemain dapat membuka syarat mode dengan pertandingan yang gagal.

### A03 — Akhir pertandingan belum dilindungi dari eksekusi ulang

Lokasi: 17196–17376. `endGame()` tidak memeriksa bahwa pertandingan masih aktif atau sudah diproses. Uji terisolasi: dua panggilan `endGame('finished')` pada kondisi Ranked yang sama menaikkan bintang dua kali. Ini membuktikan fungsi belum aman terhadap panggilan ulang; frekuensi pemicu ganda melalui UI belum diuji. Perlu satu penanda pertandingan selesai sebelum pemberian hadiah dan penyimpanan.

### A04 — Callback animasi note tidak dibatalkan dengan ID terbaru

Lokasi: 16612–16631 dan 16783–16824. Loop terus mengganti ID rAF lokal, tetapi properti `_rafId` pada elemen hanya diisi sekali. `remove()` dan `cleanupAllNotes()` membatalkan ID lama. Uji penjadwal tiruan pada LDM: setelah note dihapus masih ada satu callback, dan callback itu menjadwalkan satu frame lagi. Ini menghasilkan pekerjaan tersembunyi pada note yang sudah tidak ada.

### A05 — Layar hasil dapat mempertahankan loop note

Lokasi: 16613, 16784, 17200–17206, 17364. Loop berhenti saat state MENU. Akhir pertandingan kemudian mengubah state menjadi ENDSCREEN dengan `isPaused = true`, dan tidak memanggil `cleanupAllNotes()`. Callback yang melihat ENDSCREEN terus menjadwalkan frame. Pembersihan perlu menjadi satu prosedur akhir pertandingan, termasuk timer, note dan efek.

### A06 — Combo PvP tidak mandiri

Lokasi: 17645–17664. Kedua pemain memakai `game.combo` untuk multiplier, tetapi hanya hit P1 yang menambah combo. Akibatnya skor hit P2 dipengaruhi performa P1. Miss P2 juga tidak menghapus combo miliknya karena combo P2 belum ada. Perlu combo dan statistik per pemain, atau kebijakan skor PvP tanpa multiplier yang berlaku sama.

### A07 — Identitas mini-game tidak tersambung ke akun

Lokasi: 15731, 15854, 15988, 16125. Penyimpanan memakai `game.username || 'guest'`, sementara tidak ada assignment `game.username` dan field itu tidak ada pada objek awal game. Semua akun memakai slot guest untuk mini-game tersebut. Gunakan identitas akun yang sama dengan sistem utama; audit ini hanya menilai isolasi data dan lifecycle fitur yang sudah ada.

### A08 — Indikator LDM bisa bertentangan dengan mode aktif

Lokasi: 10359–10467, 10635–10644, 10675–10685, 15535–15625. Implementasi lama memakai `ldmEnabled`/`rl_ldm_enabled`; implementasi baru memakai `_ldmActive`/`rl_ldm`. Deklarasi toggle yang belakangan menang, sedangkan badge tetap membaca variabel lama. Preferensi lama juga bisa menjadwalkan toggle yang membalik status baru saat startup. Perlu satu status dan satu format preferensi.

## Akun, penyimpanan dan leaderboard

### A09 — Akun lokal belum menyediakan keamanan akun online

Lokasi: 14411–14425, 14476–14481, 14948–14954. Password disimpan sebagai hash FNV 32 bit tanpa salt; minimum tiga karakter. Seluruh akun, sesi, rank dan skor dapat diubah melalui penyimpanan browser. Login throttle tersimpan di memori dan hilang saat reload. Untuk profil lokal, jelaskan batas penyimpanan; untuk akun online, gunakan autentikasi dan validasi dari server.

### A10 — Logout meninggalkan sebagian data akun pada state guest

Lokasi: 14710–14724. Hanya rank, stars, immortalPoin dan highScore yang direset. `completedDiffs`, `bestRankedScore`, `bestSurvivalTime` dan `allTimeBest` masih berada di state, dan beberapa kunci globalnya tetap tersimpan. Login akun lain memuat datanya kembali, jadi ini bukan bukti semua akun otomatis tertukar; yang tidak bersih adalah transisi akun ke guest.

### A11 — Rename belum memperbarui seluruh sumber leaderboard

Lokasi: 14843–14855. Rename mengganti kunci akun dan leaderboard ranked lokal, tetapi tidak survival lokal, entri Firebase lama, atau cache leaderboard. Akibatnya nama lama bisa tetap tampil dan satu orang dapat terlihat sebagai beberapa identitas. ID akun permanen lebih tepat menjadi pemilik data daripada nama tampilan.

### A12 — Hapus akun belum menghapus seluruh rekornya

Lokasi: 14913–14937. Penghapusan membersihkan akun dan ranked lokal; survival lokal serta cache tidak dibersihkan. Kode juga tidak menghapus entri Firebase. Jangan menampilkan janji penghapusan yang lebih luas daripada pekerjaan fungsi.

### A13 — Konfigurasi online masih contoh dan status ONLINE belum membuktikan koneksi berhasil

Lokasi: 9046–9054, 9074–9077, 12213–12215. API key, sender ID dan app ID mengandung nilai contoh. `onlineLbEnabled` diset saat referensi database dibuat, sebelum pembacaan atau penulisan berhasil. Badge ONLINE bisa muncul meskipun permintaan database berikutnya gagal. Kondisi server sesungguhnya belum diverifikasi.

### A14 — Leaderboard online belum memiliki kepemilikan akun yang terbukti

Lokasi: 9097–9127. Klien mengirim username, skor, rank dan poin; identitas kunci berasal dari username, bukan UID yang diautentikasi. Aturan server tidak tersedia di folder ini. Karena itu kode ini belum menunjukkan perlindungan terhadap pemalsuan rekor atau penimpaan identitas.

### A15 — Username berbeda dapat menjadi kunci online yang sama

Lokasi: 9100, 9120, 14949. Karakter `. # $ [ ]` diganti `_`, padahal karakter tersebut diperbolehkan validasi akun. Contoh `a.b` dan `a_b` menghasilkan kunci yang sama. Karakter `/` juga tidak ditolak dan mempunyai arti jalur pada referensi database. Gunakan UID stabil dan validasi nama secara konsisten.

### A16 — Penggabungan leaderboard mengabaikan perubahan poin tertentu

Lokasi: 12158–12175. Ranked dibandingkan berdasarkan rank kemudian skor, tanpa poin Immortal, bintang terbaru atau waktu pembaruan. Uji terisolasi: entri lokal Immortal dengan 5 poin dan entri online 100 poin dengan skor sama menghasilkan 5 poin. Demikian juga penurunan rank dapat tertutup entri lama yang rank-nya lebih tinggi. Tentukan sumber otoritatif dan aturan versi data.

### A17 — Aturan pemangkasan dan urutan ranked tidak konsisten

Lokasi: 12111–12113 dibandingkan 12229–12233. Penyimpanan lokal memangkas 100 entri berdasarkan skor; UI mengurutkan berdasarkan rank dan poin Immortal. Entri yang layak tinggi menurut UI bisa sudah dibuang karena skornya lebih rendah. Gunakan satu comparator dan definisikan tie-break, termasuk bintang pada rank sama.

### A18 — Cache leaderboard tidak diinvalidasi setelah perubahan

Lokasi: 12154–12199. Cache 30 detik tidak dibatalkan oleh save, rename, delete atau sinkronisasi rank. Jika cache aktif, hasil baru bisa terlambat tampil. Cache yang diisi saat permintaan gagal juga tidak membedakan data lokal cadangan dari hasil online yang berhasil.

### A19 — Hasil penulisan Firebase belum ditangani

Lokasi: 9097–9128, 12137–12149. `try/catch` sekitar pemanggilan transaction menangani error sinkron; hasil/rejection operasi asinkron tidak ditunggu atau ditangani melalui completion callback. UI belum bisa memastikan skor berhasil disimpan atau memberi opsi mencoba ulang.

### A20 — Nama pemain dan data online dimasukkan sebagai HTML

Lokasi: 16229–16253, 17316, 17333, 12245, 12260, 12274, 12287. Nama PvP tidak melalui penyaringan sebelum interpolasi HTML. Username dari sumber leaderboard juga langsung dimasukkan ke HTML. Validasi pembuatan akun lokal tidak melindungi semua sumber ini. Gunakan textContent untuk teks dari pengguna dan verifikasi bentuk data yang dibaca.

## Gameplay, input dan waktu

### A21 — Waktu gameplay berasal dari jumlah callback interval

Lokasi: 17119–17164. Setiap callback mengurangi satu detik atau menambah satu detik, bukan menghitung selisih jam monotonik. Callback tertunda saat tab tidak aktif atau perangkat berat membuat durasi nyata menyimpang. Gerakan note juga membatasi delta ke 50 ms. Perlu clock pertandingan yang memasukkan durasi pause dan kebijakan saat tab kehilangan fokus.

### A22 — Input dapat tertahan setelah kehilangan fokus atau sentuhan batal

Lokasi: 16460–16473, 17590–17680. Ada pressedKeys dan pembersihan saat keyup/touchend, tetapi belum ada penanganan blur, visibilitychange, touchcancel. Jika event lepas tidak diterima, key tetap dianggap ditekan. Tombol panah juga tidak dicegah aksi bawaannya pada handler utama. Gejala scroll bergantung layout browser.

### A23 — Penilaian hit mengikuti piksel dan koordinat elemen visual

Lokasi: 17636–17655. Nilai dinilai dari top elemen ke `innerHeight - 120`, dengan batas 60/110 piksel. Kecepatan berubah sehingga toleransi waktu ikut berubah. Skala/shake pada game-screen ikut memengaruhi getBoundingClientRect. Target sebaiknya dinilai dari waktu atau posisi logis pertandingan, lalu dihubungkan secara eksplisit ke garis visual. Titik yang dipakai juga top note, bukan pusat note.

### A24 — Urutan note dipilih dari urutan DOM, bukan kedekatan ke target

Lokasi: 17633–17637, 16776–16778. Handler selalu memakai `notes[0]`, sementara tiap note mendapat variasi kecepatan. Penjaga cooldown membantu jarak spawn tetapi tidak membuktikan urutan kedatangan selalu sama. Potensi note yang lebih dekat tertutup pemilihan note lama perlu diuji pada tempo tinggi.

### A25 — Sisa bintang dibuang pada promosi

Lokasi: 17263–17280. Ketika bintang melebihi kebutuhan rank, rank naik satu tingkat lalu bintang diset 0. Contoh WARRIOR 2/3 mendapat 6 bintang: hadiah yang tersisa tidak terbawa. Ini pilihan desain yang perlu diputuskan, bukan otomatis bug; UI harus menjelaskannya atau sistem membawa sisa poin.

### A26 — Replay sesudah promosi mempertahankan konfigurasi rank sebelumnya

Lokasi: 17199, 17383–17410. Konfigurasi disimpan sebelum hadiah rank diproses, lalu Main Lagi memakainya tanpa mengecek ulang pilihan kesulitan dan miss limit rank baru. Contoh promosi dari MASTER dengan DEBUT ke GRANDMASTER: tombol normal GRANDMASTER hanya menawarkan EXPERT ke atas, tetapi replay dapat membawa DEBUT. Perlu validasi ulang saat memulai pertandingan.

### A27 — Unlock terutama ditegakkan pada menu

Lokasi: 15366–15367, 16171–16177, 13932, 12359. Tombol terkunci memakai isRankedUnlocked/isSurvivalUnlocked, tetapi jalur mulai mode hanya memastikan login atau menerima konfigurasi langsung. Aturan kelayakan sebaiknya diperiksa di satu pintu mulai pertandingan agar alur lain, replay dan perubahan state tidak melewatinya.

### A28 — Note dan pola acak membuat pertandingan tidak sepenuhnya sebanding

Lokasi: 16545–16574, 16595–16606, 16776–16778, 17645–17663. Jarak spawn, lane, kecepatan dan bonus note acak. PvP juga membuat note masing-masing pemain terpisah. Skor lebih tinggi dapat dipengaruhi pola/rarity, jumlah tombol dan durasi. Untuk kompetisi, tentukan apakah yang dibandingkan skor arcade, akurasi atau pola yang sama. Ini persoalan desain keadilan, bukan error sintaks.

## Performa, tampilan dan lifecycle

### A29 — Pool audio ada tetapi belum dipakai; miss bisa berbunyi dua kali

Lokasi: 10900–10933, 16621, 16804–16805, 16910–16911, 17006. `unlockAudio()` tidak ditemukan pemanggilnya. Note terlewat memanggil playSFX('miss'), lalu showFeedback('MISS') memanggilnya lagi. Satu kejadian bisa menghasilkan dua suara dan tambahan objek audio. Perlu satu jalur pemutaran tiap event dan pengaturan volume/mute.

### A30 — Toggle LDM belum memulihkan semua dekorasi yang dibuang

Lokasi: 15554–15595, 13975, 14070–14090. Saat aktif, beberapa layer dikosongkan. Saat dinonaktifkan, layer nebula/aurora/laser ditampilkan lagi tanpa selalu dibuat ulang. Star field yang awalnya menghasilkan array kosong pada LDM tidak otomatis diisi ulang saat toggle; resize membuatnya ulang. Karena itu beberapa dekorasi bisa tidak kembali meski status sudah full visual. Rupa aktual perlu konfirmasi browser. Loop galaxy juga tetap meminta rAF saat LDM, walaupun tidak menggambar.

### A31 — Navigasi mini-game belum memiliki cleanup terpusat

Lokasi: 15928–15934, 16069–16080, 16148–16168, 14322–14333. Listener spam dibersihkan lewat pembungkus goBack saja; perpindahan lain seperti ganti bahasa memanggil initMainMenu langsung. Listener dapat tetap aktif dan menahan Enter/Space. Sebaliknya, kembali ke snapshot HTML spam lewat menuStack tidak memasang ulang listener. Callback mini-game yang masih berjalan juga dapat merujuk DOM lama; finalizeGacha keluar sebelum mengembalikan gachaRunning jika log sudah tidak ada. Perlu enter/leave lifecycle tiap layar. Tidak ada perubahan mekanik mini-game dalam audit ini.

### A32 — Layar hasil belum menjelaskan penyebab hasil dengan konsisten

Lokasi: 17212, 17228–17231, 17332–17354. Rekor baru mengganti reasonText sehingga pesan kalah dapat tertutup New High Score. Hasil solo tidak menampilkan jumlah miss, Perfect/Good, akurasi atau max combo; yang ada skor dan progres rank. Sebaiknya sebab pertandingan berhenti dan pencapaian ditampilkan sebagai informasi terpisah.

### A33 — Beberapa teks panduan tertinggal dari sistem

Lokasi: 9224–9250, 12385–12392, 17728–17745. Rules menyebut Ranked hanya EXPERT/INSANE/IMPOSSIBLE, padahal rank awal menawarkan DEBUT/ELITE. Tutorial unlock menyebut NOOB/PRO/HACKER sementara tombol memakai DEBUT/ELITE/EXPERT. Tutorial menjanjikan ESC kembali ke menu saat gameplay sebenarnya pause. Rules menyebut leaderboard hanya Ranked padahal tab Survival ada. Angka threshold MASTER pada info Ranked juga ditulis ambigu (3 dan 4). Gunakan konfigurasi yang sama untuk teks aturan dan gameplay.

### A34 — CSS bertumpuk dan beberapa animasi bernama sama

Lokasi: keyframe immortalOuterRingPulse 1654/5031, mythicSparkleFloat 1695/6254, ldmBtnPulse 3405/6622. Definisi belakangan menentukan animasi bernama sama. Banyak override tema/LDM dan !important membuat penelusuran style sulit. Ini belum membuktikan semua override salah; bersihkan setelah kontrak tampilan dan screenshot acuan disepakati.

### A35 — Struktur dan penyimpanan masih rentan terhadap error sebagian

Lokasi: 9042–18032, 14476–14481, 17332. Satu blok script besar menjalankan startup, UI, penyimpanan dan gameplay. JSON parse sebagian sudah memakai try/catch, tetapi bentuk objek dan angka yang terbaca belum divalidasi konsisten, dan banyak setItem tidak menangani kegagalan. `scoreDisplay` diberi nilai tanpa deklarasi sehingga menjadi global implisit pada script saat ini; pemindahan ke module/strict mode akan gagal di bagian itu. Pisahkan tanggung jawab secara bertahap setelah bug inti terkendali.

## Hal yang sudah baik dan sebaiknya dipertahankan

- Pilihan mode mempunyai alur konfirmasi pertandingan dan tombol Main Lagi.
- Ranked mempunyai tabel hadiah, kebutuhan promosi dan kesulitan sesuai rank.
- Survival dan Overclock mempunyai profil tempo yang terpisah.
- Ada pencegah key repeat, lane cooldown, update HUD yang digabung melalui rAF, cache DOM, dan elemen flash/ring yang dipakai ulang.
- Pergerakan note sudah memakai delta waktu, meskipun clock dan lifecycle perlu dirapikan.
- Ada tiga bahasa; 132 key efektif pada masing-masing kamus dan tidak ditemukan key Indonesia yang hilang pada kamus Inggris/Jepang. Ini tidak berarti semua teks UI sudah memakai kamus: masih ada ternary Indonesia/Inggris yang melewati Jepang.
- Ada responsive CSS, dukungan touch dan prefers-reduced-motion untuk sebagian dekorasi.
- Validasi akun lokal menolak beberapa karakter HTML. Perlindungan itu perlu diterapkan pada semua sumber teks.
- Dua blok JavaScript lolos kompilasi sintaks; tidak ditemukan ID statis ganda pada HTML sebelum script utama.

## Usulan penambahan setelah perbaikan

1. Akses leaderboard dan bantuan/tutorial dari menu utama; checklist penyelesaian Classic terlihat pada profil.
2. Statistik hasil: Perfect, Good, note miss, ghost hit, max combo, akurasi. Bedakan jumlah note terlewat dari penalti miss tertimbang.
3. Pengaturan key binding, volume/mute, ukuran note, kontras, dan jumlah efek. Gunakan satu sumber konfigurasi.
4. Pause otomatis saat fokus hilang, pembersihan pressedKeys, dan countdown saat lanjut.
5. Identitas akun tetap, export/import cadangan profil lokal dan penjelasan lokasi penyimpanan. Sinkronisasi cloud memerlukan implementasi akun/server yang nyata.
6. Riwayat pertandingan berisi mode, kesulitan, durasi, tombol dan hasil. Rekor dipisahkan menurut konfigurasi yang sebanding.
7. Jika arah game ingin mengikuti musik: beatmap dengan timestamp note, audio clock dan kalibrasi offset. Ini perubahan desain besar dan harus diputuskan bersama; mode arcade acak yang ada bisa tetap menjadi mode tersendiri.
8. Panel diagnosis opsional untuk pengembang: state pertandingan, note aktif, timer aktif, FPS dan status simpan. Jangan ditaruh pada alur main biasa.

## Urutan kerja yang disarankan

1. Data dan konsistensi hasil: A01–A03, A09–A12, A20.
2. Siklus pertandingan dan input: A04–A06, A21–A22, A26–A27, A31.
3. Satu sistem LDM, suara dan pemulihan visual: A08, A29–A30.
4. Leaderboard: A13–A19 dan kebijakan perbandingan skor A28.
5. Keterjangkauan fitur, hasil pertandingan dan panduan: A23–A25, A32–A33.
6. Penyederhanaan struktur/CSS dan penambahan fitur yang dipilih bersama.

## Verifikasi saat mulai memperbaiki

- Bandingkan hasil Classic menang dan kalah; hanya kelulusan yang disepakati membuka mode.
- Akhir pertandingan dua kali harus memberi hadiah sekali; callback setelah keluar tidak mengubah skor.
- Note yang hit, miss, reset, atau keluar tidak meninggalkan callback aktif.
- PvP kedua pemain memperoleh poin yang sama untuk kondisi hit yang sama.
- Login/logout/rename/delete tidak mencampur data akun dan semua papan yang dijanjikan ikut diperbarui.
- Mode LDM sebelum/sesudah reload dan toggle menunjukkan satu status; tampilan kembali sesuai tema.
- Replay setelah promosi mematuhi kesulitan, batas miss dan hadiah rank baru.
- Fokus hilang, touchcancel, ganti bahasa, navigasi kembali dan sesi panjang tidak menyisakan listener/timer.
- Setelah browser lokal bisa diperiksa: desktop/mobile, semua bahasa, ketiga tema, popup, halaman hasil dan kedua tab leaderboard.
