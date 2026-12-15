# Peta Isolation yang diterapkan

Rentang waktu berasal dari pilihan pengguna. Waktu dihitung dari awal audio, setelah hitungan mundur. Audio asli tidak dipercepat atau diperlambat.

| Waktu lagu | Kecepatan jatuh | Jumlah | Jarak / pola | Event note |
| --- | --- | --- | --- | --- |
| 00:00–00:10 | Lambat | Sedikit | Renggang | 6 |
| 00:10–00:23 | Sedang | Sedang | Sedang | 22 |
| 00:23–00:47 | Cepat | Banyak | Rapat dengan jeda pendek | 63 |
| 00:47–00:52 | Lambat | Sedikit | Renggang | 4 |
| 00:52–01:06 | Sedang | Sedang | Sedang | 23 |
| 01:06–01:26 | Cepat | Banyak | Rapat | 69 |
| 01:26–01:55 | Cepat | Banyak | Rangkaian rapat lalu jeda | 67 |
| 01:55–02:13 | Cepat | Banyak | Rapat | 61 |
| 02:13–02:23 | Lambat | Sedikit | Renggang | 9 |
| 02:23–02:42 | Cepat | Banyak | Rangkaian rapat lalu jeda | 44 |
| 02:42–02:51 | Sedang | Sedang | Sedang | 15 |
| 02:51–03:11 | Cepat | Banyak | Rapat dengan jeda pendek | 52 |
| 03:11–03:17 | Lambat | Sedikit | Renggang | 5 |
| 03:17–03:19,24 | Penutup | Tidak ada | Jeda | 0 |

Total 440 event. Dua tombol bersamaan dihitung sebagai dua event. Jalur diacak setiap ronde, sementara waktu hit dan jumlah event tetap sama.

## Nilai yang dipilih untuk menerjemahkan tabel

- Lambat memakai waktu perjalanan ekuivalen 2,4 detik, sedang 1,8 detik, cepat 1,2 detik pada bagian yang kecepatannya stabil.
- Jarak dasar renggang 1,2 detik, sedang 0,6 detik, rapat 0,3 detik. Kandidat mengikuti fase aksen dari analisis sebelumnya dan pickup intro individual. Jumlahnya mengikuti pemilihan tersebut, bukan kuota acak.
- Rapat dengan jeda pendek memakai rangkaian 3,6 detik dan jeda 1,2 detik dalam siklus 4,8 detik dari awal bagian.
- Rangkaian rapat lalu jeda memakai rangkaian 2,4 detik dan jeda 1,2 detik dalam siklus 3,6 detik dari awal bagian.
- Aksen dua tombol hanya ditambahkan sesekali dalam bagian cepat. Tidak ada pasangan dalam bagian lambat atau sedang.

Nilai detik kecepatan, panjang rangkaian dan panjang jeda merupakan keputusan implementasi, karena tabel pengguna memberi kategori, bukan angka untuk parameter tersebut. Waktu travel merupakan ekuivalen saat satu kecepatan berlangsung stabil. Note yang melewati transisi mengikuti kecepatan bagian lagu yang sedang berjalan.

## Gerak dan timing

`ISOLATION_SEGMENTS` pada `song-mode.js` adalah sumber profil waktu. `SONG_TRAVEL` menentukan kecepatan. `songScrollAt()` mengintegrasikan kecepatan sepanjang waktu lagu. Posisi note memakai selisih jarak scroll antara waktu sekarang dan waktu hit. Dengan demikian, posisi tetap kontinu saat kecepatan berubah, dan urutan note tidak saling menyalip. Pause menghentikan clock ronde.

Kemunculan di layar dijadwalkan saat sisa jarak scroll mencapai satu panjang lintasan. Ini juga memperhitungkan perubahan kecepatan yang akan dilalui note. Penilaian tetap memakai waktu audio dengan Perfect 60 ms dan Good 140 ms. Semua note terakhir sudah keluar dari jendela Good sebelum 03:17, kemudian audio dibiarkan selesai. Durasi akhir mengikuti audio yang terdekode, sekitar 199,23 detik.

## Verifikasi

Pengujian memeriksa ke-14 batas bagian, jarak antar-event, zona jeda, penutup kosong, kontinuitas gerak dan pengacakan lane. Simulasi seluruh lagu memakai input tepat waktu dan semua 440 event memperoleh Perfect. Browser juga memeriksa hit awal, sentuh dua jari, pause, restart, replay dan batas miss.

Peta ini menerapkan pilihan pengguna. Fase aksen musik masih memakai pendekatan analisis sebelumnya. Pengujian kode tidak menggantikan penilaian pendengaran sepanjang lagu pada perangkat fisik.
