# Harmonic Resonance

Masuk melalui **Akun**, lalu pilih **Simulasi Gacha → Gacha Item Ritme**. Simulasi Klasik tetap terpisah dari dompet. Ketiga hadiah Classic tetap tersedia di bagian bawah Koleksi Ritme.

## Dari bermain ke koleksi

1. Masuk sebelum mulai. Tuntaskan pertandingan dengan skor positif. Keluar, mengulang, atau kalah tidak memberikan Dust. Classic, multipemain dan mini game tidak memberi Dust pertandingan.
2. Buka Toko Penukaran. Setiap 150 Resonance Dust dapat ditukar dengan satu Harmonic Crystal. Tombol Maksimal mempertahankan sisa Dust.
3. Pilih gacha 1× atau 10×. Hasil tersimpan sebelum animasi. Pembukaan berlangsung 6 detik, termasuk saat LDM aktif. Ketuk kartu atau tekan Enter untuk maju, gunakan Lewati atau Escape untuk melihat semua hasil.
4. Buka Koleksi Ritme untuk menyaring, melihat, memasang atau melepas kosmetik. Setiap kategori memakai satu item aktif. Ada 57 item ★3, 28 item ★4, dan 15 item ★5.
5. Buka Pencapaian untuk mengklaim hadiah satu kali per akun. Ada 200 pencapaian. Statistik kemenangan dihitung sejak pembaruan.

## Hadiah

| Mode | Syarat | Resonance Dust |
| --- | --- | --- |
| Isolation Elite | Batas 25 / 40 / 70 / 130 | 85 / 75 / 65 / 50 |
| Isolation Insane | Batas 25 / 40 / 70 / 130 | 120 / 105 / 90 / 70 |
| Ranked | Menurut rank awal, Street Performer hingga The Eternal Legend | 0 / 20 / 35 / 55 / 75 / 95 / 120 / 150 |
| Overclock | Selesai 5 / 10 menit | 145 / 320 |
| Survival | Amankan pada menit 3 / 5 / 10 / 15 / 20 / 30 | 55 / 105 / 240 / 390 / 560 / 900 |

Isolation memberi satu bonus tertinggi dari akurasi 95% (+5), 98% (+10), tanpa miss (+20), atau semua Perfect (+30). Ranked berdurasi 90 detik, menggunakan 4 tombol, dan memiliki batas tetap 25 miss untuk seluruh rank dan tingkat kesulitan. Ronde kalah saat mencapai 25 miss. Item tidak dapat menambah batas miss Ranked. Hadiah kemenangan Ranked bersifat tetap. Bonus misi dan hadiah promosi di Aula Ketenaran dihitung terpisah.

Survival memberi total pada titik terakhir yang diamankan. Setelah 30 menit, hadiah bertambah 150 tiap 5 menit. Pengali untuk 2/3/4 tombol sebesar 1/1,1/1,2. Lanjut berarti mengambil risiko kehilangan seluruh hadiah. Permainan menunggu hold aktif selesai sebelum berhenti otomatis.

## Peluang dan penyimpanan

Peluang dasar ★3 / ★4 / ★5 sebesar 89% / 10,2% / 0,8%. Pity ★4 dan ★5 terpisah, maksimal 10 dan 80 pull. Bila keduanya jatuh bersamaan, ★4 diberikan satu langkah lebih awal. Kompensasi duplikat 15 / 60 / 300 Dust. Setelah dua hasil ★5 duplikat berturut-turut, ★5 berikutnya dipilih dari item yang belum dimiliki jika tersedia.

Dompet, koleksi, penghitung, 100 hasil terakhir dan pencapaian tersimpan sebagai satu rekaman per akun di browser. Mode privat, pindah perangkat, atau menghapus data situs dapat menghilangkan akses. Web Locks mengoordinasikan transaksi antartab pada browser yang mendukungnya. Sistem ini menggunakan mata uang permainan gratis. Belum ada sinkronisasi server.

## Pengujian lokal

Jalankan `node --test tests/*.test.cjs`, lalu `node local-server.js`. Di terminal PowerShell kedua, jalankan `node tests/browser-smoke.cjs` untuk permainan. Untuk tes ekonomi dan koleksi di profil Edge sementara, set `$env:RHYTHM_RESONANCE_ONLY='1'` dan jalankan tes browser lagi. Kembalikan ke `'0'` sesudahnya.
