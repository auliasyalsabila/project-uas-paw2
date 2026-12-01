
const Stock = require('../models/stockModel');
const Product = require('../models/productModel');
const { errorHttp } = require('../middleware/errorHandler');

exports.getAll = async (req, res) => {
  const stocks = await Stock.find().populate('produk');
  res.json(stocks);
};

exports.getByProduct = async (req, res) => {
  const stock = await Stock.findOne({ produk: req.params.productId })
    .populate('produk');

  if (!stock) {
    return res.status(404).json({ message: 'Stok tidak ditemukan' });
  }

  res.json(stock);
};

exports.create = async (req, res) => {
  const body = req.body ?? {};
  const product = await Product.exists({ _id: body.produk });
  if (!product) {
    throw errorHttp(404, 'Produk tidak ditemukan');
  }

  const existingStock = await Stock.findOne({
    produk: body.produk
  });

  if (existingStock) {
    throw errorHttp(409, 'Stok produk sudah tersedia');
  }

  const stock = await Stock.create(body);
  res.status(201).json(stock);
};

exports.update = async (req, res) => {
  const { jumlahStok } = req.body ?? {};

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
};
