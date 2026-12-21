> Arsip rancangan awal. Aturan yang sudah diterapkan ada di [Harmonic Resonance](HARMONIC_RESONANCE.md).

# Rancangan Gacha Item Ritme

**Status usulan.** Menu ketiga sudah ada. Tiket, undian, dan hadiah di bawah belum aktif.

## Fungsi tiap menu

| Menu | Yang dilakukan pemain | Yang disimpan |
| --- | --- | --- |
| Simulasi Klasik | Coba gacha bebas seperti sekarang | Perilaku lama tetap |
| Gacha Item Ritme | Pilih target, lihat peluang, lalu putar dengan tiket bermain | Hasil undian, tiket dan progres target |
| Koleksi Ritme | Lihat syarat, pratinjau dan pasang item | Koleksi dan pilihan aktif per akun |

Pulse Core, Neon Echo dan Prism Drive tetap hadiah pasti dari Klasik. Versi warna khususnya bisa jadi target undian. Pemain yang sudah membuka hadiah dasar tetap memilikinya.

## Contoh tampilan di HP

```text
           GACHA ITEM RITME
           Tiket 4  ·  Serpihan 8

            ◈  NEON ECHO
             Varian Aurora
          [ Ganti target ]

     Jaminan target    6 / 10
     ■ ■ ■ ■ ■ ■ □ □ □ □

      [ Putar ×1 · 1 tiket ]
      [ Peluang ] [ Koleksi ]
             Kembali
```

## Aturan awal yang disarankan

1. Pemain yang masuk mendapat satu tiket per ronde yang berhasil diselesaikan di Klasik, Ranked, atau Mode Lagu. Keluar, mengulang dan membuka hasil lama tidak memberi tiket. Tiket gratis dari bermain.
2. Mulai dengan sembilan kosmetik. Kelompok biasa berisi empat bingkai profil, langka berisi tiga efek hit, dan epik berisi dua varian warna item. Peluang awal masing-masing kelompok 60%, 30%, dan 10%. Setiap item dalam kelompok memiliki peluang sama. Tampilkan peluang tiap item sebelum putaran.
3. Pilih satu target epik. Setelah sembilan putaran tanpa target, putaran ke-10 memberi target dengan peluang 100%. Mendapat target mereset penghitung. Ganti target mempertahankan progres dan hanya berlaku untuk putaran berikutnya.
4. Duplikat biasa, langka dan epik memberi 1, 3, dan 6 serpihan. Tukar 10 serpihan untuk memilih satu item langka. Jangan tawarkan target yang sudah dimiliki. Jika semua epik sudah dimiliki, jelaskan bahwa jaminan selesai sebelum pemain memutar lagi.
5. Kosmetik tidak mengubah skor, kecepatan, toleransi hit, atau batas miss. Efek harus tetap menjaga garis dan ekor hold terlihat.

## Alur animasi dan keamanan progres

**Pilih target → putar → simpan hasil → animasi → pasang atau kembali**

- Simpan pengurangan tiket, hadiah, riwayat dan penghitung dalam satu pembaruan profil lokal sebelum animasi. Jika penyimpanan gagal, jangan kurangi tiket atau mulai animasi. Kunci tombol saat pemrosesan agar klik ganda tidak menggandakan hasil.
- Usulan animasi 1,2 detik berupa deretan kartu yang melambat lalu menampilkan hadiah. Sediakan Lewati. LDM dan pengaturan pengurangan gerakan langsung menampilkan kartu hasil. Gunakan aset orisinal, tanpa kilatan layar penuh.
- Pada tahap pertama, data mengikuti akun di browser yang sama. Beri tahu pemain bahwa menghapus data browser bisa menghilangkan koleksi. Hindari transaksi uang dan hadiah kompetitif dengan penyimpanan lokal.

## Urutan pengerjaan

| Tahap | Selesai bila |
| --- | --- |
| 1. Koleksi | Hadiah lama tetap terbuka, sembilan kosmetik bisa dipratinjau, pilihan aktif tersimpan terpisah per akun. |
| 2. Tiket dan target | Tiket hanya diberikan sekali, undian mengurangi satu tiket, jaminan ke-10 dan penukaran duplikat lolos tes. |
| 3. Animasi | Lewati, kembali, muat ulang, serta klik ganda tidak mengubah hadiah yang sudah tersimpan. |
| 4. Pengujian | Cek bahasa Indonesia, Inggris, Jepang, layar HP dan laptop, LDM, pergantian akun, serta gagal simpan. |

Lagu dan karakter bisa dibahas setelah koleksi kosmetik berfungsi. Sebaiknya lagu utama tetap bisa dimainkan lewat progres biasa agar kesempatan mengejar skor setara.
