
const Stock = require('../models/stockModel');

exports.getAll = async (req, res) => {
  try {
    const stocks = await Stock.find().populate('produk');
    res.json(stocks);
  } catch (error) {
    console.error('Gagal mengambil daftar stok:', error.message);
    res.status(500).json({ message: 'Gagal mengambil daftar stok' });
  }
};

exports.getByProduct = async (req, res) => {
  try {
    const stock = await Stock.findOne({ produk: req.params.productId })
      .populate('produk');

    if (!stock) {
      return res.status(404).json({ message: 'Stok tidak ditemukan' });
    }

    res.json(stock);
  } catch (error) {
    console.error('Gagal mengambil stok:', error.message);
    res.status(500).json({ message: 'Gagal mengambil stok' });
  }
};

exports.create = async (req, res) => {
  try {
    const body = req.body || {};
    const existingStock = await Stock.findOne({
      produk: body.produk
    });

    if (existingStock) {
      return res.status(400).json({ message: 'Stok produk sudah tersedia' });
    }

    const stock = await Stock.create(body);
    res.status(201).json(stock);
  } catch (error) {
    console.error('Gagal menambahkan stok:', error.message);
    res.status(400).json({ message: 'Data stok tidak valid' });
  }
};

exports.update = async (req, res) => {
  try {
    const { jumlahStok } = req.body || {};

    if (jumlahStok === undefined) {
      return res.status(400).json({ message: 'Data stok tidak valid' });
    }

    const stock = await Stock.findOneAndUpdate(
      { produk: req.params.productId },
      { jumlahStok },
      { new: true, runValidators: true }
    );

    if (!stock) {
      return res.status(404).json({ message: 'Stok tidak ditemukan' });
    }

    res.json(stock);
  } catch (error) {
    console.error('Gagal memperbarui stok:', error.message);
    res.status(400).json({ message: 'Data stok tidak valid' });
  }
};
