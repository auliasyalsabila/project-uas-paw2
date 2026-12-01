# ATKMart API

Backend REST API untuk toko alat tulis ATKMart, dibuat dengan Node.js, Express, MongoDB, dan JWT.

## Prasyarat

- Node.js versi 20.19.0 atau lebih baru, dikelola melalui NVM.
- MongoDB lokal atau database MongoDB Atlas.

## Instalasi dan menjalankan

```powershell
npm install
Copy-Item .env.example .env
```

Isi `MONGODB_URI` sesuai alamat MongoDB dan ganti `JWT_SECRET` dengan secret acak yang kuat. `JWT_EXPIRES_IN` menentukan masa berlaku token (default `1d`); `PORT` bersifat opsional dan default-nya `5000`.
`CORS_ORIGIN` dapat berisi daftar origin yang dipisahkan koma, misalnya `http://localhost:5173,http://localhost:3000`. Bila kosong atau tidak diatur, semua origin diizinkan.

Jalankan mode pengembangan dengan restart otomatis:

```powershell
npm run dev
```

Jalankan server biasa:

```powershell
npm start
```

## Data contoh

File `data/seedData.json` berisi akun, kategori, produk, dan stok contoh. Jalankan:

```powershell
node seed.js
```

Seed biasa menambahkan data yang belum ada dan tidak menimpa data yang sudah ada. Opsi yang tersedia:

```powershell
node seed.js --reset
node seed.js --dry-run
```

`--reset` menghapus kategori, produk, stok, dan keranjang sebelum mengisi ulang. `--dry-run` memeriksa data terhadap schema tanpa menghubungkan ke database. Gunakan akun contoh dari `data/seedData.json`; jangan gunakan akun contoh di lingkungan produksi.

## Endpoint

Semua endpoint diawali `/api`. Endpoint GET produk, kategori, dan stok bersifat publik. Endpoint lain memerlukan token JWT pada header `Authorization` (format `Bearer <token>` atau token polos). Akses admin memerlukan akun dengan role `admin`.

| Method | Path | Login | Khusus admin | Contoh body / parameter |
|---|---|---:|---:|---|
| POST | `/api/auth/register` | Tidak | Tidak | `{"nama":"Nama","email":"nama@example.com","password":"rahasia123"}` |
| POST | `/api/auth/login` | Tidak | Tidak | `{"email":"nama@example.com","password":"rahasia123"}` |
| GET | `/api/categories` | Tidak | Tidak | — |
| GET | `/api/categories/:id` | Tidak | Tidak | `:id` ObjectId kategori |
| POST | `/api/categories` | Ya | Ya | `{"namaKategori":"Alat Tulis","deskripsi":"Perlengkapan menulis"}` |
| PUT | `/api/categories/:id` | Ya | Ya | `{"namaKategori":"Alat Tulis","deskripsi":"Perlengkapan menulis"}` |
| DELETE | `/api/categories/:id` | Ya | Ya | `:id` ObjectId kategori |
| GET | `/api/products` | Tidak | Tidak | Query opsional: `?nama=pulpen&kategori=<ObjectId>` |
| GET | `/api/products/:id` | Tidak | Tidak | `:id` ObjectId produk |
| POST | `/api/products` | Ya | Ya | `{"namaProduk":"Pulpen","deskripsi":"Tinta hitam","harga":3500,"kategori":"<ObjectId>","gambar":""}` |
| PUT | `/api/products/:id` | Ya | Ya | `{"namaProduk":"Pulpen","harga":4000}` |
| DELETE | `/api/products/:id` | Ya | Ya | `:id` ObjectId produk |
| GET | `/api/stocks` | Tidak | Tidak | — |
| GET | `/api/stocks/:productId` | Tidak | Tidak | `:productId` ObjectId produk |
| POST | `/api/stocks` | Ya | Ya | `{"produk":"<ObjectId>","jumlahStok":20}` |
| PUT | `/api/stocks/:productId` | Ya | Ya | `{"jumlahStok":25}` |
| GET | `/api/cart` | Ya | Tidak | — |
| POST | `/api/cart` | Ya | Tidak | `{"produk":"<ObjectId>","jumlah":2}` |
| PUT | `/api/cart/:productId` | Ya | Tidak | `{"jumlah":3}` |
| DELETE | `/api/cart/:productId` | Ya | Tidak | `:productId` ObjectId produk |
| GET | `/api/orders` | Ya | Tidak | — |
| GET | `/api/orders/:id` | Ya | Tidak | `:id` ObjectId pesanan |
| POST | `/api/orders/checkout` | Ya | Tidak | `{"alamat":"Jalan Contoh No. 1"}` |
| PUT | `/api/orders/:id/status` | Ya | Ya | `{"status":"Siap Diambil"}` |
| GET | `/api/transactions` | Ya | Ya | — |
| GET | `/api/transactions/:id` | Ya | Tidak | `:id` ObjectId transaksi; user hanya dapat melihat transaksi miliknya |
| POST | `/api/transactions/pay` | Ya | Tidak | `{"pesanan":"<ObjectId>","metodePembayaran":"Transfer Bank"}` |

Status pesanan yang dapat diubah admin: `Menunggu Pembayaran` → `Dibatalkan`; `Diproses` → `Siap Diambil` atau `Dibatalkan`; `Siap Diambil` → `Selesai`. Pembayaran mengubah status `Menunggu Pembayaran` menjadi `Diproses`.

## Pagination dan filter

Respons berhalaman untuk `GET /api/products`, `GET /api/orders`, dan `GET /api/transactions` berbentuk `{ data, page, limit, total, totalPages }`. Nilai bawaan `limit` adalah 10, maksimum limit 50, minimum page 1, dan maksimum page 100000.

Parameter yang tersedia:

- `page` dan `limit`: semua endpoint berhalaman.
- `sort`: `namaProduk`, `harga`, atau `createdAt` untuk produk; `createdAt` atau `totalHarga` untuk pesanan; `createdAt` untuk transaksi. Awalan `-` untuk urutan menurun.
- `fields`: pilihan field produk yang dipisahkan koma.
- `nama`, `kategori`, `hargaMin`, `hargaMax`: filter produk.
- `status`: filter pesanan dengan nilai status yang valid.
- `metodePembayaran`, `statusPembayaran`: filter transaksi.

Contoh:

- Produk: `GET /api/products?page=1&limit=10&sort=-harga&fields=namaProduk,harga,gambar&nama=pulpen&hargaMin=1000&hargaMax=10000`
- Pesanan: `GET /api/orders?page=1&limit=10&sort=-createdAt&status=Menunggu%20Pembayaran`
- Transaksi: `GET /api/transactions?page=1&limit=10&sort=-createdAt&metodePembayaran=Transfer%20Bank&statusPembayaran=Berhasil`

Data kembar menghasilkan kode 409: email terdaftar, nama kategori kembar, atau stok produk sudah tersedia. Kesalahan API menggunakan JSON `{ "message": "Pesan" }`; kesalahan validasi menggunakan `{ "message": "Data tidak valid", "detail": [...] }`.

Setiap item pesanan menyimpan salinan `namaProduk` dan `gambar` saat checkout. Front end harus memakai `item.namaProduk` dan `item.gambar`; `item.produk` dapat bernilai `null` apabila produk telah dihapus.

## Keputusan desain

Stok tidak memiliki endpoint DELETE karena mengikuti siklus hidup produk: menghapus produk juga menghapus stoknya, sedangkan barang habis diatur dengan mengubah stok menjadi 0. Keranjang dikosongkan otomatis setelah checkout berhasil. Pemeriksaan stok yang menentukan dilakukan saat checkout secara atomik, dan total harga selalu dihitung oleh server saat checkout berdasarkan harga produk saat itu.

## Catatan untuk front end

1. Alur status: `Menunggu Pembayaran` → (bayar) `Diproses` → `Siap Diambil` → `Selesai`. Pesanan hanya dapat dibatalkan dari `Menunggu Pembayaran` atau `Diproses`. Perpindahan `Menunggu Pembayaran` ke `Diproses` terjadi otomatis melalui endpoint pembayaran, bukan endpoint status.
2. Pesanan diambil langsung di toko. Karena checkout mewajibkan field `alamat`, kirim teks seperti `"Ambil di toko"` pada field tersebut.
3. Header `Authorization` menerima token polos atau format `Bearer <token>`.
4. Checkout menggunakan `POST /api/orders/checkout` (bukan `POST /api/orders`). Transaksi dibuat melalui `POST /api/transactions/pay`.
5. Daftar produk tidak memuat stok; ambil stok melalui `GET /api/stocks` atau `GET /api/stocks/:productId`.
6. Field `gambar` pada produk berisi alamat gambar (URL); tidak ada fitur upload.
7. Jika database sudah memiliki pesanan berstatus lama `Dikirim`, jalankan migrasi satu kali dengan `node scripts/migrateStatus.js`. Jangan jalankan bila tidak ada data lama yang perlu dimigrasikan.

## Alur pemakaian

1. Daftar melalui `/api/auth/register`, lalu login melalui `/api/auth/login`.
2. Salin token dari hasil login dan kirim pada header `Authorization`.
3. Lihat produk melalui `GET /api/products`.
4. Tambahkan produk ke keranjang melalui `POST /api/cart`.
5. Checkout melalui `POST /api/orders/checkout`.
6. Bayar pesanan melalui `POST /api/transactions/pay`.

## Deploy ke Vercel

`vercel.json` mengarahkan semua path ke `app.js`. Atur `MONGODB_URI`, `JWT_SECRET`, dan `JWT_EXPIRES_IN` pada Environment Variables project Vercel. Untuk MongoDB Atlas, atur Network Access agar menerima koneksi dari Vercel; opsi `0.0.0.0/0` mengizinkan koneksi dari semua alamat dan perlu dipertimbangkan risikonya.
