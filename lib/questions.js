// pg: opsi pertama adalah jawaban benar (server mengacak urutannya).
// isi: semua jawaban yang diterima.
// esai: rubrik [label, ...kata kunci]; 3 poin rubrik terpenuhi = nilai penuh.
// Teks setelah baris kosong pertama ditampilkan sebagai kode.
const pg = (text, options, why) => ({ type: 'pg', text, options, why });
const isi = (text, accept, why) => ({ type: 'isi', text, accept, why });
const esai = (text, rubric, model) => ({ type: 'esai', text, rubric, model });

export const LEVELS = [
  {
    name: 'Dasar Komputer',
    questions: [
      pg('Komponen mana yang menyimpan data sementara saat program berjalan dan kosong ketika listrik mati?',
        ['RAM', 'SSD', 'ROM', 'Hard disk'], 'RAM bersifat volatile: isinya hilang tanpa daya.'),
      pg('Laptop dengan RAM 4 GB melambat setiap membuka banyak tab. Task Manager menunjukkan memori 96%. Upgrade mana yang paling tepat?',
        ['Menambah RAM', 'Mengganti monitor ke 144 Hz', 'Menambah kipas pendingin', 'Mengganti kartu Wi-Fi'], 'Bottleneck ada di memori, jadi RAM yang perlu ditambah.'),
      pg('Satu byte terdiri dari berapa bit?', ['8', '4', '10', '16'], '1 byte = 8 bit.'),
      isi('Tulis pintasan keyboard Windows untuk membuka Task Manager secara langsung.',
        ['ctrl+shift+esc', 'ctrl shift esc', 'ctrl+shift+escape', 'control+shift+escape', 'control+shift+esc'], 'Ctrl+Alt+Del hanya membuka menu, bukan langsung Task Manager.'),
      isi('Ubah bilangan biner 1010 menjadi desimal.', ['10', 'sepuluh'], '8 + 0 + 2 + 0 = 10.'),
      isi('Di terminal Linux, perintah apa yang menampilkan isi folder saat ini?',
        ['ls', 'ls -l', 'ls -a', 'ls -la', 'ls -al', 'dir'], 'ls adalah singkatan dari list.'),
      esai('Jelaskan perbedaan RAM dan SSD: sifat penyimpanannya, kecepatannya, dan kegunaannya.', [
        ['RAM bersifat sementara', 'sementara', 'volatile', 'hilang'],
        ['SSD menyimpan permanen', 'permanen', 'non-volatile', 'tetap ada', 'tetap tersimpan', 'jangka panjang'],
        ['Perbandingan kecepatan', 'cepat', 'lambat'],
        ['Kegunaan masing-masing', 'program', 'aplikasi', 'file', 'sistem operasi'],
      ], 'RAM menyimpan data sementara untuk program yang sedang berjalan dan isinya hilang saat komputer mati. SSD menyimpan file dan sistem operasi secara permanen. RAM jauh lebih cepat daripada SSD.'),
      esai('Laptop temanmu tersambung ke Wi-Fi, tetapi tidak bisa membuka situs apa pun. Tuliskan langkah pemeriksaanmu.', [
        ['Bandingkan dengan perangkat lain', 'perangkat lain', 'hp lain', 'laptop lain', 'device lain', 'ponsel'],
        ['Restart router atau modem', 'router', 'modem'],
        ['Uji koneksi atau DNS', 'ping', 'dns', 'ipconfig', 'alamat ip'],
        ['Cek pihak penyedia', 'isp', 'provider', 'penyedia', 'operator'],
      ], 'Cek dulu apakah perangkat lain juga bermasalah. Jika ya, restart router dan hubungi ISP. Jika hanya laptop itu, lakukan ping ke 8.8.8.8 lalu periksa pengaturan DNS.'),
    ],
  },
  {
    name: 'Web & Jaringan',
    questions: [
      pg('Browser menerima status HTTP 404. Apa artinya?',
        ['Resource tidak ditemukan', 'Server mengalami error internal', 'Resource dipindahkan permanen', 'Permintaan berhasil'], 'Kode 4xx adalah kesalahan sisi klien; 404 berarti Not Found.'),
      pg('Dengan box-sizing bawaan, berapa lebar total kotak ini dari tepi border kiri ke tepi border kanan?\n\n.box {\n  width: 200px;\n  padding: 20px;\n  border: 5px solid black;\n}',
        ['250px', '200px', '225px', '240px'], 'content-box: 200 + (20 × 2) + (5 × 2) = 250px.'),
      pg('Apa tugas utama DNS?',
        ['Menerjemahkan nama domain menjadi alamat IP', 'Mengenkripsi isi halaman web', 'Membagikan alamat IP ke perangkat di LAN', 'Memblokir lalu lintas berbahaya'], 'Pembagian alamat IP di LAN adalah tugas DHCP.'),
      isi('Berapa nomor port bawaan untuk HTTPS?', ['443'], 'HTTP memakai 80, HTTPS memakai 443.'),
      isi('Dalam REST API, metode HTTP apa yang dipakai untuk menghapus resource?', ['delete'], 'Contoh: DELETE /users/7.'),
      isi('Lengkapi nama method untuk mengambil elemen pertama yang cocok dengan selector:\n\nconst menu = document.________(".menu");',
        ['querySelector', 'document.querySelector', 'querySelector(".menu")', 'document.querySelector(".menu")'], 'querySelectorAll mengembalikan semua elemen yang cocok.'),
      esai('Apa yang terjadi sejak kamu mengetik alamat situs di browser sampai halamannya tampil?', [
        ['Pencarian DNS', 'dns', 'alamat ip'],
        ['Membuka koneksi', 'tcp', 'tls', 'koneksi', 'handshake'],
        ['Mengirim request HTTP', 'request', 'permintaan', 'meminta'],
        ['Server memberi respons', 'respon', 'response', 'membalas', 'mengirim html'],
        ['Browser me-render halaman', 'render', 'menampilkan', 'css'],
      ], 'Browser mencari alamat IP lewat DNS, membuka koneksi TCP dan TLS, lalu mengirim request HTTP. Server membalas dengan response berisi HTML, kemudian browser me-render HTML, CSS, dan JavaScript.'),
      esai('Bandingkan metode GET dan POST. Kapan masing-masing dipakai, dan di mana datanya dikirim?', [
        ['GET untuk mengambil data', 'mengambil', 'ambil data', 'membaca', 'mendapatkan', 'meminta data'],
        ['POST untuk mengirim atau membuat data', 'mengirim', 'membuat', 'menambah', 'kirim data', 'menyimpan'],
        ['Letak data: URL atau body', 'url', 'body', 'query'],
        ['Idempotensi atau cache', 'idempoten', 'cache', 'bookmark', 'riwayat'],
      ], 'GET dipakai untuk mengambil data, parameternya ada di URL, dan hasilnya bisa disimpan di cache. POST dipakai untuk mengirim atau membuat data, isinya ada di body, dan tidak idempoten.'),
    ],
  },
  {
    name: 'Pemrograman & Database',
    questions: [
      pg('Apa output kode JavaScript ini?\n\nconsole.log(typeof null);', ['object', 'null', 'undefined', 'number'], 'Ini perilaku lama JavaScript yang dipertahankan demi kompatibilitas.'),
      pg('Berapa kompleksitas waktu terburuk binary search pada array terurut berisi n elemen?', ['O(log n)', 'O(n)', 'O(1)', 'O(n log n)'], 'Setiap langkah membuang separuh ruang pencarian.'),
      pg('Kamu ingin menampilkan semua pelanggan, termasuk yang belum pernah memesan. Lengkapi query ini:\n\nSELECT p.nama, o.id\nFROM pelanggan p\n________ pesanan o ON o.pelanggan_id = p.id;',
        ['LEFT JOIN', 'INNER JOIN', 'RIGHT JOIN', 'JOIN'], 'LEFT JOIN mempertahankan semua baris tabel kiri; kolom pesanan berisi NULL bila tidak ada pasangan.'),
      isi('Apa output kode Python ini?\n\nprint(len({1, 2, 2, 3}))', ['3', 'tiga'], 'Set membuang duplikat, jadi tersisa {1, 2, 3}.'),
      isi('Struktur data apa yang memakai prinsip LIFO (last in, first out)?', ['stack', 'tumpukan', 'stack (tumpukan)'], 'Queue memakai FIFO, stack memakai LIFO.'),
      isi('Klausa SQL apa yang menyaring hasil setelah GROUP BY, misalnya COUNT(*) > 5?', ['having'], 'WHERE menyaring baris sebelum pengelompokan, HAVING sesudahnya.'),
      esai('Apa fungsi indeks pada database, dan mengapa kita tidak memasang indeks di semua kolom?', [
        ['Mempercepat pencarian', 'mempercepat', 'lebih cepat', 'percepat'],
        ['Menghindari full scan', 'scan', 'seluruh tabel', 'semua baris', 'seluruh baris', 'satu per satu'],
        ['Memperlambat penulisan', 'insert', 'update', 'penulisan', 'tulis', 'memperlambat'],
        ['Memakan ruang', 'ruang', 'storage', 'penyimpanan', 'disk', 'memori'],
      ], 'Indeks mempercepat pencarian karena database tidak perlu memindai seluruh tabel. Namun setiap INSERT dan UPDATE juga harus memperbarui indeks sehingga lebih lambat, dan indeks memakan ruang disk.'),
      esai('Fungsi ini selalu menghasilkan NaN jika items tidak kosong. Jelaskan penyebabnya dan cara memperbaikinya.\n\nfunction total(items) {\n  let sum;\n  for (const i of items) sum += i.harga;\n  return sum;\n}', [
        ['sum bernilai undefined', 'undefined', 'belum diberi nilai', 'tidak diberi nilai', 'tidak ada nilai awal', 'belum diinisialisasi', 'tidak diinisialisasi'],
        ['undefined + angka = NaN', 'dijumlah', 'penjumlahan', 'ditambah', 'undefined +'],
        ['Mulai sum dari 0', '= 0', '=0', 'dengan 0', 'dari 0', 'nilai awal 0', 'nol', 'reduce'],
      ], 'Variabel sum belum diberi nilai awal sehingga isinya undefined. Ketika undefined ditambah angka, hasilnya NaN. Perbaikannya: let sum = 0.'),
    ],
  },
  {
    name: 'DevOps & Keamanan',
    questions: [
      pg('Apa arti izin file setelah perintah ini?\n\nchmod 640 rahasia.txt',
        ['Pemilik baca-tulis, grup baca, lainnya tanpa akses', 'Pemilik baca, grup baca-tulis, lainnya tanpa akses', 'Semua orang boleh membaca', 'Pemilik akses penuh, grup baca-tulis, lainnya baca'], '6 = baca + tulis, 4 = baca, 0 = tanpa akses.'),
      pg('Mana pilihan terbaik untuk menyimpan password pengguna di database?', ['Argon2id', 'MD5', 'SHA-1', 'Base64'], 'Argon2id sengaja lambat dan memakai salt; Base64 bahkan bukan hash.'),
      pg('Setelah menjalankan perintah ini, alamat mana yang dibuka dari komputer host?\n\ndocker run -p 8080:80 nginx', ['http://localhost:8080', 'http://localhost:80', 'http://nginx:80', 'http://localhost:8000'], 'Formatnya -p host:container.'),
      isi('Tulis satu perintah Git untuk membuat branch bernama fitur sekaligus berpindah ke sana.',
        ['git checkout -b fitur', 'git switch -c fitur', 'git switch --create fitur'], 'git branch fitur hanya membuat branch tanpa berpindah.'),
      isi('Apa nama serangan yang menyisipkan JavaScript jahat ke halaman web yang dibuka pengguna lain?',
        ['xss', 'cross-site scripting', 'cross site scripting', 'cross-site scripting (xss)', 'cross site scripting (xss)'], 'Cegah dengan escaping output dan Content Security Policy.'),
      isi('Tulis perintah untuk me-restart layanan nginx di Linux yang memakai systemd.',
        ['systemctl restart nginx', 'sudo systemctl restart nginx', 'systemctl restart nginx.service', 'sudo systemctl restart nginx.service', 'service nginx restart', 'sudo service nginx restart'], 'systemctl mengelola unit systemd.'),
      esai('Apa celah keamanan pada kode ini, bagaimana penyerang memanfaatkannya, dan bagaimana memperbaikinya?\n\ndb.query("SELECT * FROM users WHERE email = \'" + email + "\'");', [
        ['Menyebut SQL injection', 'injection', 'injeksi'],
        ['Input dapat mengubah query', 'or 1=1', "' or", 'mengubah query', 'menyisipkan', 'input', 'digabung'],
        ['Query berparameter', 'prepared', 'parameter', 'placeholder', 'binding'],
        ['Pertahanan tambahan', 'validasi', 'hak akses', 'orm', 'least privilege'],
      ], "Kode ini rentan SQL injection karena input pengguna digabung langsung ke query. Penyerang bisa mengirim ' OR 1=1 -- untuk membaca semua data. Perbaiki dengan prepared statement, ditambah validasi input."),
      esai('Jelaskan apa itu CI/CD dan manfaatnya bagi tim pengembang.', [
        ['Proses berjalan otomatis', 'otomatis', 'otomasi', 'automat'],
        ['Integrasi kode berkala', 'integrasi', 'integration', 'merge', 'menggabung', 'digabung'],
        ['Pengujian', 'test', 'pengujian', 'diuji', 'menguji'],
        ['Rilis atau deployment', 'deploy', 'rilis', 'delivery'],
        ['Bug cepat ditemukan', 'bug', 'kesalahan', 'error', 'lebih cepat'],
      ], 'CI menggabungkan perubahan kode secara berkala dan menjalankan pengujian otomatis. CD meneruskan hasilnya sampai siap rilis atau langsung di-deploy. Manfaatnya: bug cepat ditemukan dan rilis lebih kecil risikonya.'),
    ],
  },
  {
    name: 'Arsitektur Sistem',
    questions: [
      pg('Menurut teorema CAP, ketika terjadi partisi jaringan, sistem terdistribusi harus memilih antara…',
        ['Konsistensi dan ketersediaan', 'Kecepatan dan keamanan', 'Biaya dan skalabilitas', 'Latensi dan enkripsi'], 'Partisi tidak bisa dihindari, jadi pilihannya C atau A selama partisi berlangsung.'),
      pg('Dua orang membeli stok terakhir pada saat bersamaan. Cara mana yang mencegah stok menjadi minus?',
        ['UPDATE … SET stok = stok - 1 WHERE id = 7 AND stok > 0, lalu cek jumlah baris berubah', 'SELECT stok, cek di aplikasi, lalu UPDATE tanpa transaksi', 'Menonaktifkan tombol beli di frontend setelah diklik', 'Menambah read replica untuk database'], 'Pengecekan dan pengurangan terjadi dalam satu operasi atomik.'),
      pg('Bagaimana urutan output kode ini?\n\nsetTimeout(() => console.log("A"), 0);\nPromise.resolve().then(() => console.log("B"));\nconsole.log("C");',
        ['C, B, A', 'A, B, C', 'C, A, B', 'B, C, A'], 'Kode sinkron dulu, lalu microtask (Promise), baru task (setTimeout).'),
      isi('Dua server paralel masing-masing punya ketersediaan 90% dan gagal secara independen. Layanan hidup selama salah satunya hidup. Berapa persen ketersediaan totalnya?',
        ['99', '99%', '99 %', '99 persen'], '1 − (0,1 × 0,1) = 0,99.'),
      isi('Pola desain apa yang menghentikan sementara panggilan ke layanan yang terus gagal, agar kegagalan tidak merambat?', ['circuit breaker', 'circuit-breaker', 'circuitbreaker', 'circuit breaker pattern'], 'Statusnya: closed, open, dan half-open.'),
      isi('Kode status HTTP berapa yang dikirim ketika klien melewati batas rate limit?', ['429', '429 too many requests'], '429 Too Many Requests, sering disertai header Retry-After.'),
      esai('API yang biasanya merespons dalam 200 ms menjadi 5 detik saat trafik naik. Bagaimana kamu mencari penyebabnya dan apa solusinya?', [
        ['Mengukur dulu', 'monitor', 'log', 'profil', 'tracing', 'metrik', 'mengukur', 'apm'],
        ['Memeriksa query database', 'query', 'indeks', 'index', 'n+1', 'database'],
        ['Caching', 'cache', 'caching', 'redis', 'cdn'],
        ['Menambah kapasitas', 'scal', 'skala', 'load balanc', 'tambah server', 'menambah server', 'replika'],
        ['Memindahkan ke antrean', 'antrean', 'antrian', 'queue', 'asinkron', 'background'],
      ], 'Mulai dari metrik dan tracing untuk menemukan bagian yang lambat. Periksa query database, indeks, dan N+1. Setelah itu pasang cache untuk data yang sering dibaca, pindahkan kerja berat ke antrean, dan tambah server di belakang load balancer bila perlu.'),
      esai('Startup dengan 3 developer ingin langsung memakai microservices. Apa saranmu? Bandingkan dengan monolit.', [
        ['Monolit lebih sederhana', 'sederhana', 'simpel', 'mudah'],
        ['Microservices menambah kerumitan', 'kompleks', 'rumit', 'jaringan', 'overhead', 'operasional'],
        ['Skala atau deploy terpisah', 'scal', 'skala', 'independen', 'terpisah', 'deploy'],
        ['Mempertimbangkan ukuran tim', 'tim', 'developer', 'orang'],
        ['Pecah saat dibutuhkan', 'bertahap', 'nanti', 'modular', 'dipecah', 'memecah'],
      ], 'Mulai dengan monolit modular karena lebih sederhana untuk tim kecil. Microservices memungkinkan deploy dan skala terpisah, tetapi menambah kerumitan jaringan dan operasional. Pecah layanan secara bertahap saat kebutuhannya nyata.'),
    ],
  },
];
