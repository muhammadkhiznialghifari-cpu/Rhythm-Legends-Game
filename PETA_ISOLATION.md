# Peta Isolation

Pilih Isolation → Elite atau Insane → batas miss 25, 40, 70, atau 130. Waktu dihitung dari awal audio Opus. Setiap pasangan dihitung sebagai dua note dan satu kali tekan bersamaan.

| Tingkat | Tunggal | Pasangan | Hold | Total note | Puncak 1 detik | Puncak 5 detik |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Elite | 475 | 150 | 75 | 850 | 7 | 27 |
| Insane | 600 | 225 | 100 | 1.150 | 9 | 36 |

## Sebaran per bagian

| Waktu | Kecepatan | Elite | Insane |
| --- | --- | ---: | ---: |
| 00:00–00:10 | Lambat | 12 | 12 |
| 00:10–00:23 | Sedang | 52 | 72 |
| 00:23–00:47 | Cepat | 117 | 157 |
| 00:47–00:52 | Lambat | 16 | 21 |
| 00:52–01:06 | Sedang | 58 | 78 |
| 01:06–01:26 | Cepat | 97 | 133 |
| 01:26–01:55 | Cepat | 138 | 188 |
| 01:55–02:13 | Cepat | 87 | 119 |
| 02:13–02:23 | Lambat | 31 | 42 |
| 02:23–02:42 | Cepat | 88 | 119 |
| 02:42–02:51 | Sedang | 40 | 55 |
| 02:51–03:11 | Cepat | 94 | 128 |
| 03:11–03:17 | Lambat | 20 | 26 |
| 03:17–selesai | Penutup | 0 | 0 |

## Cara membaca chart

- Intro memakai sepuluh waktu tersendiri. Mulai detik 9,605, setiap karakter di `ISOLATION_PHRASES` mewakili 150 ms. Kolom pertama untuk Elite dan kedua untuk Insane. Setiap baris mencakup 4,8 detik, dengan satu slot tambahan di baris terakhir.
- `x` berarti tunggal, `D` pasangan, `H` hold 300 ms, dan `.` jeda. Misalnya `H..x` memberi waktu 150 ms untuk melepas tombol setelah hold selesai. Tidak ada input lain selama hold.
- Aksen dipilih dengan bantuan kenaikan energi pada audio Opus dan fase ketukan sebelumnya. Kecocokan setiap aksen dengan pendengaran pemain masih perlu diuji di perangkat nyata.
- Setiap ronde mengacak jalur dengan mempertahankan waktu dan jenis note. Jika tersedia pilihan aman lain, permainan menghindari kombinasi yang sama pada ketukan yang sama dari ronde terakhir tingkat itu dalam sesi ini. Tombol yang sama mendapat jeda minimal sekitar 300 ms setelah hit atau ujung hold.
- Waktu perjalanan pada kecepatan tetap adalah 2,4 detik untuk lambat, 1,8 detik untuk sedang, dan 1,2 detik untuk cepat. `songScrollAt()` menjaga posisi tetap kontinu saat kecepatan berubah.

## Verifikasi

`tests/song-sections.test.cjs` memeriksa batas bagian, jumlah note, puncak kepadatan dalam jendela berjalan, jarak setelah hold, pengacakan jalur, penutup kosong, dan simulasi Perfect untuk kedua tingkat.
