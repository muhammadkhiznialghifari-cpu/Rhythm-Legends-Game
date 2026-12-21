# Isolation · riwayat analisis Song Mode

**Status aktif:** Isolation memakai 850 note di Elite atau 1.150 note di Insane, batas miss 25/40/70/130, dan kecepatan jatuh per bagian 2,4/1,8/1,2 detik. Lihat `PETA_ISOLATION.md` untuk peta yang berlaku dan `HANDOFF_AI_SONG_MODE.md` untuk ringkasan mesin. Angka 559, 440, 417, 408 serta aturan lama di bawah adalah catatan versi terdahulu; jangan digunakan sebagai spesifikasi game sekarang.

## Arsip versi terdahulu

Pada salah satu versi lama, kepadatan naik menjadi 559 event, sekitar 27% di atas 440. Batas bagian dan kecepatan saat itu tetap sama. Hit tambahan berupa pickup di bagian sedang serta pasangan lebih sering di bagian cepat. Gunakan `PETA_ISOLATION.md` untuk data aktif.

## Peta manual versi lama

Tabel pengguna dengan 14 bagian pernah diterapkan dengan total 440 event, kecepatan lambat/sedang/cepat, jeda pendek, rangkaian lalu jeda, dan penutup kosong mulai 03:17. Lihat `PETA_ISOLATION.md` untuk jumlah aktif. Gerak memakai integral kecepatan agar tidak meloncat saat transisi. Semua bagian di bawah merupakan riwayat, bukan profil aktif.

## Song Mode versi 4

Label difficulty dan slider waktu dihapus dari alur Song Mode. Pilih Isolation lalu batas miss 10/25/40. Pilihan dipertahankan saat restart/replay. Note terlewat sekarang memeriksa akhir pertandingan. Jalur diacak setiap ronde dengan waktu hit dan pasangan yang tetap sama. Chart waktu lama masih digunakan sambil menunggu penilaian manual pada `PANDUAN_PENILAIAN_ISOLATION.md`. Kecepatan perjalanan masih 1,65 detik. Catatan versi sebelumnya di bawah merupakan riwayat.

Versi SONG MIX 3 mempertahankan waktu hit versi kedua dan menambah sembilan pasangan dua tombol, menjadi 417 note. Pola menyapu, bergantian, dan lompat memakai urutan lane tetap per frasa. Warna menunjukkan lane, simbol ◆ menunjukkan pasangan. Kecepatan perjalanan tetap 1,65 detik. Strip lagu menunjukkan bagian dan posisi audio, dengan hitungan mundur dua detik sebelum musik mulai. Penilaian tidak memberi bonus acak untuk warna. Volume musik dari 0,65 menjadi 0,9. Jalur SFX memakai feedback yang sudah ada agar setiap hit hanya memutar satu efek.

Perubahan ini memperjelas variasi pola dan tampilan. Waktu ketukan musikal masih mengikuti chart analisis sebelumnya. Belum ada penilaian pendengaran penuh sepanjang lagu pada perangkat fisik.

Chart kedua memakai aset Opus web. Pemeriksaan kenaikan energi pada sinyal mono 12 kHz dalam jendela 5 ms menemukan aksen berulang dekat kelipatan 300 ms + 5 ms atau + 155 ms. Fase pada analisis lama dihitung relatif terhadap awal tiap cuplikan. Angka itu tidak bisa langsung dibandingkan tanpa menyamakan titik nol.

Chart tetap berisi 408 note dari 2,165 hingga 190,205 detik. Intro memakai titik individual, lalu pola 4,8 detik dengan kepadatan berbeda. Jarak minimum 300 ms. Sisa akhir lagu dibiarkan meluruh. Penilaian memakai jam audio, pusat note dan garis bertemu pada target. Perkiraan latensi perangkat bisa dikoreksi lewat slider ±300 ms.

Saat restart, batas miss sebelumnya kembali ke nilai bawaan. Sekarang Song Mode konsisten tanpa batas miss. Input keyboard dan sentuh melalui handler yang sama. Tes browser memeriksa hit pertama serta akhir dipercepat. Kesesuaian musikal seluruh lagu masih perlu dinilai dengan mendengarkan.

## Catatan eksplorasi awal sebelum chart tetap

Sumber lokal: `Isolation - Copy.mp3`; aset web: `Isolation - Game.opus`.

| Ukuran | Hasil |
| --- | --- |
| Durasi terdekode | sekitar 199,23 detik (3:19) |
| Sumber | MP3 44,1 kHz stereo, 320 kbps, dengan cover tertanam |
| Kandidat tempo dari lonjakan energi | sekitar 100 BPM, atau hitungan ganda 200 BPM |
| Intro lebih tenang | sekitar 0–20 detik |
| Badan lagu lebih kuat | sekitar 20–190 detik |
| Outro melemah | sekitar 190–199 detik |

Angka tempo masih **hipotesis**, bukan chart yang sudah dikalibrasi. Metode `tools/analyze-song.cjs` menghitung kenaikan energi dan korelasi keterulangan; drum, melodi dan efek dapat menghasilkan puncak selain ketukan utama. Uji fase pada lima bagian menghasilkan fase 0,11–0,31 detik terhadap grid 100 BPM, sehingga satu offset belum terbukti konsisten. Belum ada penentuan beat pertama, perubahan tempo lokal, atau verifikasi ketukan dengan pendengaran. Jangan membuat daftar note dari pembulatan `t = offset + n * 0,6` sebelum offset dan BPM diuji pada beberapa titik lagu.

Untuk chart yang benar: tandai downbeat awal dan beberapa downbeat di tengah/akhir, ukur drift, pilih waktu hit tiap note, spawn lebih awal sesuai travel time layar, nilai input terhadap waktu audio, dan tes pause/restart/replay serta kalibrasi offset perangkat. Mode arcade acak tidak berubah hanya karena lagu menjadi aset web.
