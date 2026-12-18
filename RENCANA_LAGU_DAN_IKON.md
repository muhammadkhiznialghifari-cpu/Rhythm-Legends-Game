# Rencana berikutnya dan analisis ikon

## Hasil pekerjaan saat ini

Isolation kini memiliki 650 event note yang tersebar di 13 bagian dimainkan. Aksen akhir memakai empat tombol ADJL. Jeda dan kecepatan jatuh mengikuti peta lagu. Pilihan batas miss adalah 25, 40, dan 65. Bunyi hit Song Mode sudah tersedia. Lagu kedua serta set ikon baru masih dalam perencanaan.

Peninjauan alur audio menemukan frame/input masih bisa berjalan ketika AudioContext terhenti atau ditangguhkan. Permainan sekarang menjeda dan menampilkan petunjuk untuk melanjutkan audio. Penolakan permintaan resume juga memulihkan kondisi pause, dengan pemeriksaan sesi agar callback lama tidak menjeda ronde baru. Rules tiga bahasa menjelaskan perilaku ini.

## Usulan urutan pengembangan

| Urutan | Pekerjaan | Hasil yang dituju |
| --- | --- | --- |
| 1 | Tentukan dua lagu berikutnya dan berkas audio yang boleh dipakai di situs | Katalog tiga lagu dengan identitas berbeda |
| 2 | Pisahkan katalog lagu dan chart dari mesin pemutar | Tiap lagu punya durasi, fase beat, jeda, dan pola note sendiri |
| 3 | Buat chart lagu kedua yang lebih melodis | Notes mengikuti aksen lagu dengan jalur acak tiap ronde |
| 4 | Buat chart lagu ketiga yang lebih energik | Pola dan kepadatan berbeda dari Isolation dan lagu kedua |
| 5 | Uji sinkronisasi audio, sentuh HP, keyboard, jeda, dan tiga bahasa | Ketiga lagu layak dimainkan |
| 6 | Tambah volume musik dan efek suara terpisah | Pemain dapat menyeimbangkan musik dan feedback |
| 7 | Buat pratinjau ikon mode pada layar laptop dan HP | Memilih satu gaya visual sebelum penggantian |

Saat ini berkas audio web yang tersedia hanya Isolation. Judul dan audio lagu kedua dan ketiga belum ditentukan. Setiap lagu direncanakan memiliki chart sendiri, dengan jalur tetap acak dan tanpa pemilih difficulty baru.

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
