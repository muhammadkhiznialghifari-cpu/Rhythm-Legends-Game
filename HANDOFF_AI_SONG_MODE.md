# Handoff AI untuk beat dan gameplay Rhythm Legends

Pembaruan kepadatan terbaru memakai 559 event. Ketukan selingan ditambah di bagian sedang dan pasangan diperbanyak di bagian cepat. Lihat `PETA_ISOLATION.md` untuk jumlah per bagian. Nilai 440/417 di catatan lama adalah riwayat. Interupsi audio kini memulihkan pause dan menampilkan petunjuk resume. Analisis ikon ada di `RENCANA_LAGU_DAN_IKON.md` dan belum diterapkan ke UI.

## Pembaruan peta manual

Pengguna sudah memberikan 14 rentang waktu. Profil tersebut kini diterapkan dengan 440 event dan jeda penutup mulai 03:17. Baca `PETA_ISOLATION.md` sebagai sumber perilaku terbaru. `ISOLATION_SEGMENTS`, `SONG_TRAVEL`, dan `songScrollAt()` pada `song-mode.js` menggantikan gerak travel tetap dan profil lama 417 event di catatan handoff sebelumnya. Nilai travel ekuivalen adalah lambat 2,4 detik, sedang 1,8 dan cepat 1,2. Gerak memakai integral kecepatan yang kontinu. Tampilan indikator menunjukkan kategori kecepatan aktif. Pembagian waktu ini sudah dipilih pengguna, sementara panjang siklus jeda dan nilai detik kecepatan dipilih saat implementasi.

Uji `node --test tests/song-sections.test.cjs` memeriksa profil tersebut serta simulasi input seluruh lagu. Bagian handoff lama di bawah mencatat pendekatan awal dan harus dibaca dengan pembaruan ini.

Dokumen ini disiapkan atas permintaan pemilik game untuk diberikan ke AI lain. Gunakan bersama kode dan file audio. Dokumen ini sendiri tidak memuat seluruh kode atau audionya.

## Tujuan pekerjaan berikutnya

Pemilik masih merasa note Isolation kurang sesuai dengan musik. Tugas utama adalah menganalisis audio, memastikan waktu hit sesuai aksen yang dipilih, dan menerapkan catatan manual pengguna per bagian lagu. Jangan menganggap pengujian otomatis membuktikan ketepatan musikal.

## Akses proyek

| Bagian | Lokasi |
| --- | --- |
| Repository publik | https://github.com/muhammadkhiznialghifari-cpu/Rhythm-Legends-Game |
| Website | https://muhammadkhiznialghifari-cpu.github.io/Rhythm-Legends-Game/ |
| Folder lokal | `C:\Users\Lenovo LOQ\Documents\final game` |
| Branch | `main` |
| Game utama | `RHYTHM LEGENDS.HTML` |
| Mesin Song Mode | `song-mode.js` |
| Tampilan Song Mode | `song-mode.css` |
| Penyesuaian layar gameplay | `responsive-game.css` |
| Audio yang benar-benar dimainkan | `Isolation - Game.opus` |
| Audio sumber lokal | `Isolation - Copy.mp3`, tidak dilacak Git |
| Riwayat analisis musik | `ANALISIS_LAGU_ISOLATION.md` |
| Lembar catatan pengguna | `PANDUAN_PENILAIAN_ISOLATION.md` |
| Analisis sinyal awal | `tools/analyze-song.cjs` |

Durasi audio sekitar 199,23 detik. Versi Opus sekitar 1,2 MB, sumber MP3 sekitar 8 MB. Analisis untuk chart final sebaiknya memakai Opus yang dimainkan game agar titik nol sampelnya sama.

## Keputusan pengguna yang harus dipertahankan

- Alur Song Mode adalah pilih lagu → pilih batas miss 10/25/40 → main.
- Satu lagu sudah tersedia, yaitu Isolation. Rencana awal tiga lagu belum berarti dua lagu lain sudah tersedia.
- Song Mode tidak menampilkan difficulty seperti DEBUT dan tidak memiliki slider geser waktu.
- Jalur note harus acak di semua mode. Dalam Song Mode, acak lane setiap mulai, restart dan replay sambil mempertahankan waktu hit yang sesuai musik.
- Note bersamaan harus memakai lane berbeda. Warna menandai lane, tanpa bonus skor acak berdasarkan warna.
- Pengguna ingin memberi catatan waktu secara manual sebelum menentukan laju per bagian.
- Masukkan aturan baru yang penting ke Rules. Kontrol keyboard dan layar sentuh, ukuran laptop/HP, pause dan replay harus tetap berfungsi.
- Batasi perubahan pada bagian yang diperlukan dan pertahankan perubahan lokal milik pengguna. Jangan mengubah mode atau mini-game yang tidak berhubungan dengan tugas musik.

## Format catatan pengguna

```text
Dari 00:__ sampai __:__
Kecepatan note: lambat / sedang / cepat
Jumlah note: sedikit / sedang / banyak
Jarak antar-note: renggang / sedang / rapat
```

Pengguna boleh membagi waktu bebas sampai 03:19. Jangan mengharuskan ia menebak BPM. Jika jumlah dan jarak perlu diselaraskan, rangkaian rapat dapat diselingi jeda. Bedakan laju jatuh di layar, jumlah event di suatu bagian, dan jarak waktu antar-event. Ketiganya saling berkaitan, tetapi tidak identik.

Laju perjalanan yang pernah diusulkan adalah sekitar 2,2 detik untuk santai, 1,8 untuk sedang dan 1,5 untuk cepat. Itu pilihan desain yang belum disetujui sebagai peta bagian lagu. Nilai aktif masih tetap 1,65 detik. Musik tetap diputar pada kecepatan aslinya.

## Cara mesin berjalan saat ini

```text
Pilih lagu → fetch Opus → decodeAudioData → makeSongChart()
    ↓
Pilih miss limit → startGameplaySession() → startSongPlayback()
    ↓
randomizeSongLanes() → AudioBufferSourceNode → animation frame
    ↓
Posisi note dan penilaian input sama-sama membaca songTime()
```

`songLead` adalah 2 detik sebelum musik mulai. `songTravel` adalah 1,65 detik waktu perjalanan note. `songTime()` menghitung posisi ronde dari `AudioContext.currentTime`, `songStart`, dan `songOffset`.

Untuk event chart pada waktu `t` dalam lagu, waktu hit aktif adalah `t + songLead + songDelay`. Note dimunculkan saat waktu hit kurang dari atau sama dengan `songTime() + songTravel`. Pusat note diposisikan terhadap pusat `.target-line` dalam koordinat lokal lane. Hindari menilai dari top elemen atau menganggap posisi garis selalu sama dengan `innerHeight - 120`.

`songDelay` memakai perkiraan `baseLatency + outputLatency`, dibatasi 0,4 detik. Nilai ini perlu dievaluasi terhadap perangkat dan posisi audio yang benar-benar terdengar. Tidak ada kalibrasi manual aktif. Jangan menganggap seluruh latency input, audio dan layar sudah teratasi hanya oleh rumus tersebut.

Pause menyimpan offset dan menghentikan source. Resume membuat source baru dari offset yang disimpan. Restart mengulang dari nol. Source dan animation frame harus berhenti saat kalah, selesai, atau keluar. Ada `sessionId` untuk memisahkan callback ronde lama dan baru.

## Chart sekarang dan batas bukti

Chart memiliki 417 event, termasuk 9 aksen dua tombol. Waktu dibuat dari pola frasa 4,8 detik, slot 300 ms, pergeseran aksen 150 ms di beberapa bagian, dan beberapa koreksi individual pada intro. Chart ini adalah hasil pendekatan analisis sinyal, belum chart yang dikurasi lewat pendengaran penuh.

Analisis awal mengarah ke sekitar 100 BPM atau hitungan ganda 200 BPM. Ini hipotesis. Analisis kenaikan energi mengandung respons dari drum, melodi, dan efek. Puncak energi tidak otomatis menunjukkan beat atau downbeat yang harus dimainkan. Label bagian INTRO/BUILD/PULSE/BREAK/FINALE/OUTRO di indikator adalah pembagian kasar dalam kode, bukan anotasi musik tervalidasi.

`decorateSongChart()` membentuk event dan aksen pasangan, kemudian `randomizeSongLanes()` menentukan lane saat ronde dimulai. Saat merombak chart, pertahankan konsistensi pasangan dan uji jarak pengulangan per lane. Jangan menambah delay acak ke waktu hit yang seharusnya sinkron.

## Input, skor dan miss

| Hal | Perilaku |
| --- | --- |
| Keyboard solo | A, D, J, L untuk Song Mode |
| Sentuh | Tekan lane, event diteruskan ke handler gameplay yang sama |
| Pasangan ◆ | Kedua lane ditekan bersamaan, masing-masing dinilai |
| Perfect | Selisih absolut sampai 60 ms, skor dasar 1000 |
| Good | Sampai 140 ms, skor dasar 500 |
| Note terlewat | Tambah 1 miss |
| Ghost hit | Tekanan tanpa note yang dapat dinilai, tambah 2 miss |
| Input sangat telat | Ada perlindungan singkat agar satu kesalahan tidak dihitung Miss sekaligus Ghost Hit |
| Batas | Dipilih 10, 25, atau 40 dan berlaku saat restart/replay |
| SFX | Feedback memutar satu efek, hindari pemanggilan tambahan yang menggandakan suara |

`checkGameOver()` dipanggil dari frame Song Mode dan jalur input. `calculateMaxMiss()` di HTML memiliki cabang Song Mode yang mempertahankan pilihan yang valid. Pilihan juga disalin oleh `saveLastGameConfig()` dan `playAgain()` lewat `maxMiss`.

## Titik integrasi HTML

Cari deklarasi efektif sebelum mengedit file utama yang besar. `startGameplaySession()`, `_doStartGameplaySession()`, `resetIngame()`, `stopGameplayActivity()`, `togglePause()`, dan `handleGameplayKeyDown()` menghubungkan mesin lagu dengan lifecycle game. Mode arcade memakai `spawnNotes()` dan `createNote()` dengan jalur acak.

`showRules()` menambahkan `renderSongRules()` dalam bahasa Indonesia, Inggris dan Jepang. Perbarui Rules apabila ambang hit, batas miss, penalti, kontrol, atau makna simbol berubah. Hapus atau perbaiki penjelasan yang sudah usang.

## Menjalankan dan memeriksa

```powershell
node local-server.js
```

Buka http://127.0.0.1:8000/ dari folder proyek. Gunakan server karena pemuatan audio memakai fetch. Port hanya bind ke localhost. Membuka HTML melalui file:// dapat membuat fetch gagal.

```powershell
node --test tests/account-storage.test.cjs tests/round-lifecycle.test.cjs
$env:RHYTHM_SONG_ONLY = '1'
node tests/browser-smoke.cjs
```

Untuk seluruh pemeriksaan browser, hapus environment variable `RHYTHM_SONG_ONLY` lalu jalankan script yang sama. Script memakai Microsoft Edge headless dan profil sementara. Ia mencakup pemuatan audio, hit awal, pasangan, lane baru saat restart dengan waktu tetap, batas miss, pause/replay, dan ukuran tampilan. Unit test dan simulasi input membuktikan perilaku kode, bukan kualitas chart secara musikal.

Uji tampilan pada laptop, tablet, HP portrait dan landscape. Periksa apakah lane, skor, tombol pause/restart dan menu keluar viewport. Verifikasi input sentuh, multi-touch, perubahan orientasi, audio yang diblokir sebelum interaksi, tab kehilangan fokus, serta pemutaran ulang. Browser fisik Android/iOS dan latency headset Bluetooth memerlukan pemeriksaan tersendiri. Jangan mengklaim semua perangkat sudah teruji dari emulasi viewport saja.

## Hasil yang diminta dari AI penerima

Pada penyiapan handoff ini, pemeriksaan layout lane dan HUD lolos pada 320×568, 390×844, 768×1024, 844×390 dan 1366×768 untuk keenam mode ritme. Pasangan note juga diuji lewat event sentuh dua titik yang dikirim ke browser pada viewport HP. Pemeriksaan tersebut menggunakan emulasi browser, bukan perangkat fisik. Server lokal diperbaiki agar mengirim CSS sebagai `text/css`, JavaScript sebagai `text/javascript`, dan Opus sebagai `audio/ogg`.

1. Baca kode dan dengarkan audio yang dimainkan game. Tandai onset, ketukan dasar, downbeat, jeda, transisi dan akhir lagu dengan timestamp.
2. Laporkan interval yang belum jelas. Hindari menetapkan satu BPM/offset global tanpa pemeriksaan drift di awal, tengah dan akhir.
3. Gunakan catatan manual pengguna bila sudah tersedia. Jika belum, hasilkan peta bagian sebagai usulan yang bisa ditinjau, tanpa mengatasnamakannya sebagai pilihan pengguna.
4. Pisahkan data chart, profil laju per bagian dan pengacakan lane. Tentukan timestamp note dari musik dan jaga kesinambungan gerak di batas perubahan laju.
5. Periksa sinkronisasi lewat audio dan input nyata serta lifecycle. Dokumentasikan pengujian yang benar-benar dilakukan dan batasnya.
6. Perbarui Rules dan dokumentasi yang terdampak. Berikan ringkasan file yang berubah dan hasil verifikasi.

Pemilik ingin penjelasan Indonesia yang sederhana dengan tabel atau visual secukupnya. Hindari meminta ia mengerjakan langkah teknis rutin yang bisa dikerjakan AI sendiri.
