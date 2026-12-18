# Handoff AI: Song Mode Rhythm Legends

Dokumen ini menjelaskan perilaku **yang aktif sekarang**. Jika memerlukan rincian jumlah note per bagian, baca `PETA_ISOLATION.md`. `ANALISIS_LAGU_ISOLATION.md` dan bagian lama `PERUBAHAN_RHYTHM_LEGENDS.md` adalah riwayat pengembangan, bukan spesifikasi terkini.

## Akses dan berkas utama

| Bagian | Lokasi |
| --- | --- |
| Repository | https://github.com/muhammadkhiznialghifari-cpu/Rhythm-Legends-Game |
| Game web | https://muhammadkhiznialghifari-cpu.github.io/Rhythm-Legends-Game/ |
| Game utama | `RHYTHM LEGENDS.HTML` |
| Mesin dan chart Song Mode | `song-mode.js` |
| Audio yang dimainkan | `Isolation - Game.opus` |
| Peta bagian dan jumlah note | `PETA_ISOLATION.md` |
| Tes chart | `tests/song-sections.test.cjs` |
| Tes alur browser | `tests/browser-smoke.cjs` |

Sumber MP3 lokal bernama `Isolation - Copy.mp3` tidak disertakan di repository. Untuk menilai waktu hit, gunakan Opus yang benar-benar dimainkan game; durasinya sekitar 199,24 detik.

## Perilaku aktif

- Song Mode saat ini hanya berisi **Isolation**. Alurnya pilih lagu → pilih batas miss **25, 40, atau 65** → main. Tidak ada pilihan difficulty atau penggeser waktu note.
- Chart memiliki **700 event note** dalam 13 bagian yang dimainkan dan satu bagian penutup tanpa note mulai **03:17**. Aksen akhir sekitar **03:16,5** memakai keempat jalur A/D/J/L bersamaan.
- Waktu hit dan jumlah event tetap mengikuti chart. Posisi jalur diacak setiap mulai, restart, dan replay; note serentak memakai jalur berbeda.
- `ISOLATION_SEGMENTS` memuat batas bagian lagu. `SONG_TRAVEL` memberi waktu perjalanan ekuivalen lambat **2,4 detik**, sedang **1,8 detik**, cepat **1,2 detik**. `songScrollAt()` menjaga posisi note tetap kontinu saat kecepatan berubah. Musik tidak dipercepat.
- `songLead` memberi dua detik sebelum audio dimulai. Posisi dan penilaian memakai waktu audio melalui `songTime()`. `songDelay` memperhitungkan perkiraan latensi keluaran audio, dibatasi 0,4 detik; ini bukan kalibrasi semua perangkat.
- Perfect berlaku sampai selisih 60 ms dan Good sampai 140 ms. Note terlewat menambah satu miss; input tanpa note yang dapat dinilai menambah dua miss. Bunyi hit dan efek tombol sudah ada.
- Pause dapat dilakukan melalui tombol atau ESC. Kehilangan fokus atau audio yang terhenti juga menjeda ronde. Resume menampilkan hitung mundur tiga detik dengan arena tetap terlihat. Restart mempertahankan pilihan batas miss.
- Rules untuk Song Mode tersedia dalam bahasa Indonesia, Inggris, dan Jepang. Mode arcade memakai musik latar sendiri dan note acak, bukan chart beat Isolation.

## Batas bukti musikal

Peta waktu berasal dari rentang yang dipilih pemilik game, tetapi fase aksen dan waktu hit masih menggunakan pendekatan analisis sinyal. Nilai sekitar 100/200 BPM pernah menjadi hipotesis, bukan tempo yang terverifikasi. Lulus tes otomatis membuktikan konsistensi kode dan alur browser, **bukan** bahwa semua 700 hit sudah pas dengan bunyi yang terdengar. Dengarkan bagian awal, tengah, transisi, dan akhir di perangkat nyata sebelum mengubah chart. Catat timestamp hit yang terasa terlalu awal atau lambat; bedakan masalah waktu hit dari kecepatan jatuh dan kepadatan note.

## Menjalankan pemeriksaan

```powershell
node --test tests/account-storage.test.cjs tests/round-lifecycle.test.cjs tests/song-sections.test.cjs
node local-server.js
```

Saat server lokal berjalan di `http://127.0.0.1:8000/`, jalankan `node tests/browser-smoke.cjs` di terminal lain. Tes browser memakai Edge headless dan profil sementara; ia memeriksa pemuatan audio, input keyboard dan emulasi sentuh, miss limit, pause/resume, restart/replay, tiga bahasa, mode lain, serta beberapa ukuran layar. Emulasi sentuh tidak menggantikan uji HP fisik dan headset dengan latensi berbeda.

## Jika membuat perubahan

Pertahankan waktu chart saat mengacak jalur. Untuk lagu baru, gunakan audio dan chart tersendiri. Periksa kembali kontrol, pause, restart, Rules tiga bahasa, dan tes browser. Ubah hanya perilaku yang diperlukan, lalu jelaskan bagian musik yang benar-benar sudah diperiksa dengan mendengar.
