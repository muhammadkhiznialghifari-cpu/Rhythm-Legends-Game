# Rencana berikutnya dan analisis ikon

## Hasil pekerjaan saat ini

Isolation ditambah dari 440 menjadi 559 event note. Tambahan terutama berupa ketukan selingan pada bagian sedang dan pasangan dua tombol yang lebih sering pada bagian cepat. Rentang waktu, kecepatan jatuh dan siklus jeda tetap mengikuti peta sebelumnya. Lagu, ikon dan susunan menu tidak diganti dalam pekerjaan ini.

Peninjauan alur audio menemukan frame/input masih bisa berjalan ketika AudioContext terhenti atau ditangguhkan. Permainan sekarang menjeda dan menampilkan petunjuk untuk melanjutkan audio. Penolakan permintaan resume juga memulihkan kondisi pause, dengan pemeriksaan sesi agar callback lama tidak menjeda ronde baru. Rules tiga bahasa menjelaskan perilaku ini.

## Usulan urutan pengembangan

| Urutan | Pekerjaan | Hasil yang dituju |
| --- | --- | --- |
| 1 | Tinjau kepadatan Isolation setelah penambahan | Chart lebih ramai dengan ritme yang masih terbaca |
| 2 | Pisahkan katalog lagu dan data chart dari mesin pemutar | Menambah lagu baru tanpa menyalin mesin gameplay |
| 3 | Tambah lagu kedua yang lebih melodis | Variasi suasana dengan profil waktu tersendiri |
| 4 | Tambah lagu ketiga yang lebih energik | Tantangan berbeda lewat chart dan pola musik |
| 5 | Tambah volume musik dan efek suara terpisah | Pemain dapat menyeimbangkan musik dan feedback |
| 6 | Setelah arahan visual disepakati, buat satu set ikon | Identitas visual yang konsisten |

Saat ini folder proyek hanya memiliki satu lagu sumber dan satu versi web Isolation. Belum ada lagu kedua atau ketiga yang dipilih. Tidak ada difficulty baru yang diusulkan untuk menu. Tiap lagu memiliki karakter dan profil bagian masing-masing.

## Analisis tampilan ikon, belum diterapkan

Kode saat ini memakai emoji pada banyak ikon mode, dan SVG khusus pada Ranked. Keduanya memiliki gaya yang berbeda. Emoji juga mengikuti tampilan font atau sistem perangkat. Kesan bawaan ini dapat menjelaskan mengapa ikon terasa kurang menyatu dengan identitas game. Tampilan emoji sendiri tidak menunjukkan apakah sebuah desain dibuat AI.

| Pilihan | Kelebihan | Batas yang perlu dipikirkan |
| --- | --- | --- |
| SVG khusus untuk ikon tombol | Tajam saat diperbesar, warna dan bentuk dapat diseragamkan | Memerlukan satu set desain dengan gaya yang sama |
| WebP atau PNG untuk ilustrasi | Cocok untuk cover lagu dan artwork yang detail | Perlu ukuran ekspor, transparansi dan kompresi yang sesuai |
| Emoji yang ada | Sederhana dan sudah tersedia | Gaya visual mengikuti sistem pengguna |

Rekomendasi desain adalah SVG bergaya neon yang seragam untuk kontrol dan mode ritme, lalu WebP untuk cover lagu. Tulisan tombol tetap ada agar makna ikon jelas. Usulan bentuk meliputi gelombang audio untuk Song Mode, empat lane untuk Classic, perisai untuk Ranked, simbol tak hingga untuk Survival, petir untuk Overclock, serta dua pemain untuk PvP. Pilih ketebalan garis, proporsi, dan ukuran yang sama untuk satu set.

Jika kelak disetujui, mulai dari pratinjau beberapa ikon lalu lihat pada laptop dan HP sebelum mengganti seluruh set. Pengguna pada permintaan ini hanya meminta analisis, sehingga belum ada ikon, ilustrasi, atau layout tombol yang diubah.

## Batas pemeriksaan

Fokus perbaikan bug kali ini adalah mesin lagu, pengacakan lane, siklus pause/replay, dan interupsi audio. Ini bukan audit ulang seluruh kode game. Uji otomatis memeriksa perilaku program. Penilaian musikal melalui pendengaran dan perangkat fisik tetap dibutuhkan untuk menyempurnakan chart.
