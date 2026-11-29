// seed.js - mengisi database ATKMart dengan data contoh (kategori, produk, stok, 2 akun).
//
// Letakkan di folder root project (sejajar app.js), dan data/seedData.json di folder data/.
//
// Pemakaian:
//   node seed.js            -> menambah data yang belum ada (aman diulang, tidak menimpa data yang sudah ada)
//   node seed.js --reset    -> menghapus kategori, produk, stok, dan keranjang, lalu mengisi ulang
//   node seed.js --dry-run  -> memeriksa data terhadap schema tanpa menyentuh database
//
// Khusus pengembangan lokal. Jangan dipakai di database produksi.
require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const connectDB = require('./config/db');
const Category = require('./models/categoryModel');
const Product = require('./models/productModel');
const Stock = require('./models/stockModel');
const Cart = require('./models/cartModel');
const User = require('./models/userModel');
const data = require('./data/seedData.json');

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const DRY_RUN = args.includes('--dry-run');

// Memastikan setiap produk merujuk kategori yang ada di seedData.json
function cekReferensi() {
  const namaKategori = new Set(data.categories.map((c) => c.namaKategori));
  const salah = data.products.filter((p) => !namaKategori.has(p.kategori));
  if (salah.length > 0) {
    throw new Error(
      'Kategori tidak ditemukan untuk produk: ' + salah.map((p) => p.namaProduk).join(', ')
    );
  }
}

// Memeriksa semua dokumen terhadap schema Mongoose, tanpa koneksi database
async function dryRun() {
  cekReferensi();
  const fakeId = new mongoose.Types.ObjectId();

  const docs = [
    ...data.categories.map((c) => new Category(c)),
    ...data.products.map(
      (p) =>
        new Product({
          namaProduk: p.namaProduk,
          deskripsi: p.deskripsi,
          harga: p.harga,
          kategori: fakeId,
        })
    ),
    ...data.products.map((p) => new Stock({ produk: fakeId, jumlahStok: p.jumlahStok })),
    ...data.users.map((u) => new User({ ...u, password: 'placeholder' })),
  ];

  for (const doc of docs) {
    await doc.validate();
  }

  console.log('Dry run berhasil: semua data sesuai schema.');
  console.log(
    `${data.users.length} user, ${data.categories.length} kategori, ` +
      `${data.products.length} produk, ${data.products.length} stok.`
  );
}

async function run() {
  cekReferensi();
  await connectDB();
  console.log(`Database: ${mongoose.connection.name}`);

  if (RESET) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      Stock.deleteMany({}),
      Cart.deleteMany({}),
    ]);
    console.log('Kategori, produk, stok, dan keranjang lama dihapus.');
  }

  // Akun contoh: dibuat hanya jika emailnya belum terdaftar
  for (const u of data.users) {
    const ada = await User.findOne({ email: u.email });
    if (!ada) {
      await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
      console.log(`+ user ${u.email} (${u.role})`);
    }
  }

  // Kategori: $setOnInsert supaya data yang sudah ada tidak ditimpa
  const idKategori = {};
  for (const c of data.categories) {
    const doc = await Category.findOneAndUpdate(
      { namaKategori: c.namaKategori },
      { $setOnInsert: { deskripsi: c.deskripsi } },
      { upsert: true, new: true }
    );
    idKategori[c.namaKategori] = doc._id;
  }
  console.log(`Kategori: ${data.categories.length} diperiksa`);

  // Produk dan stok
  let produkBaru = 0;
  for (const p of data.products) {
    const { jumlahStok, kategori, namaProduk, ...sisa } = p;

    const sebelum = await Product.exists({ namaProduk });
    const produk = await Product.findOneAndUpdate(
      { namaProduk },
      { $setOnInsert: { ...sisa, kategori: idKategori[kategori] } },
      { upsert: true, new: true }
    );
    if (!sebelum) produkBaru += 1;

    await Stock.findOneAndUpdate(
      { produk: produk._id },
      { $setOnInsert: { jumlahStok } },
      { upsert: true, new: true }
    );
  }
  console.log(`Produk: ${produkBaru} baru ditambahkan, ${data.products.length - produkBaru} sudah ada`);

  console.log('Selesai.');
}

(async () => {
  try {
    if (DRY_RUN) {
      await dryRun();
    } else {
      await run();
    }
  } catch (error) {
    console.error('Seed gagal:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
})();
