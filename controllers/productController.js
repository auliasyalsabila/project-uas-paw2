
const Product = require('../models/productModel');
const Stock = require('../models/stockModel');
const Cart = require('../models/cartModel');

exports.getAll = async (req, res) => {
  try {
    const filter = {};

    if (req.query.nama) {
      const nama = String(req.query.nama).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.namaProduk = { $regex: nama, $options: 'i' };
    }

    if (req.query.kategori) {
      filter.kategori = req.query.kategori;
    }

    const products = await Product.find(filter)
      .populate('kategori');

    res.json(products);
  } catch (error) {
    console.error('Gagal mengambil daftar produk:', error.message);
    res.status(500).json({ message: 'Gagal mengambil daftar produk' });
  }
};

exports.getById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('kategori');

    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }

    res.json(product);
  } catch (error) {
    console.error('Gagal mengambil produk:', error.message);
    res.status(500).json({ message: 'Gagal mengambil produk' });
  }
};

exports.create = async (req, res) => {
  try {
    const product = await Product.create(req.body || {});
    res.status(201).json(product);
  } catch (error) {
    console.error('Gagal menambahkan produk:', error.message);
    res.status(400).json({ message: 'Data produk tidak valid' });
  }
};

exports.update = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body || {},
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }

    res.json(product);
  } catch (error) {
    console.error('Gagal memperbarui produk:', error.message);
    res.status(400).json({ message: 'Data produk tidak valid' });
  }
};

exports.remove = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Produk tidak ditemukan' });
    }

    await Promise.all([
      Stock.deleteMany({ produk: product._id }),
      Cart.updateMany(
        { 'items.produk': product._id },
        { $pull: { items: { produk: product._id } } }
      )
    ]);

    await product.deleteOne();

    res.json({ message: 'Produk berhasil dihapus' });
  } catch (error) {
    console.error('Gagal menghapus produk:', error.message);
    res.status(500).json({ message: 'Gagal menghapus produk' });
  }
};
