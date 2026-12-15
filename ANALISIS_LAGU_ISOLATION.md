# Analisis awal Isolation untuk Song Mode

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
