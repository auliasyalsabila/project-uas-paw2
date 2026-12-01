
const Product = require('../models/productModel');
const Stock = require('../models/stockModel');
const Cart = require('../models/cartModel');
const Category = require('../models/categoryModel');
const { errorHttp } = require('../middleware/errorHandler');
const { parsePagination, parseSort, parseFields } = require('../utils/queryHelper');

exports.getAll = async (req, res) => {
  const filter = {};

  if (req.query.nama !== undefined) {
    const nama = String(req.query.nama).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.namaProduk = { $regex: nama, $options: 'i' };
  }

  if (req.query.kategori !== undefined) {
    filter.kategori = String(req.query.kategori);
  }

  const hargaMinQuery = req.query.hargaMin === undefined
    ? undefined
    : String(req.query.hargaMin);
  const hargaMaxQuery = req.query.hargaMax === undefined
    ? undefined
    : String(req.query.hargaMax);
  const hargaMin = hargaMinQuery === undefined ? undefined : Number(hargaMinQuery);
  const hargaMax = hargaMaxQuery === undefined ? undefined : Number(hargaMaxQuery);

  if (hargaMin !== undefined && (!hargaMinQuery.trim() || !Number.isFinite(hargaMin))) {
    throw errorHttp(400, 'hargaMin harus berupa angka');
  }
  if (hargaMax !== undefined && (!hargaMaxQuery.trim() || !Number.isFinite(hargaMax))) {
    throw errorHttp(400, 'hargaMax harus berupa angka');
  }
  if (hargaMin !== undefined && hargaMax !== undefined && hargaMin > hargaMax) {
    throw errorHttp(400, 'hargaMin tidak boleh lebih besar dari hargaMax');
  }
  if (hargaMin !== undefined || hargaMax !== undefined) {
    filter.harga = {};
    if (hargaMin !== undefined) filter.harga.$gte = hargaMin;
    if (hargaMax !== undefined) filter.harga.$lte = hargaMax;
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query, ['namaProduk', 'harga', 'createdAt']);
  const select = parseFields(req.query, [
    'namaProduk', 'deskripsi', 'harga', 'kategori', 'gambar', 'createdAt'
  ]);
  const query = Product.find(filter).select(select).sort(sort).skip(skip).limit(limit);
  if (!select || select.split(' ').includes('kategori')) {
    query.populate('kategori', 'namaKategori');
  }
  const [data, total] = await Promise.all([
    query,
    Product.countDocuments(filter)
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
};

exports.getById = async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('kategori');

  if (!product) {
    return res.status(404).json({ message: 'Produk tidak ditemukan' });
  }

  res.json(product);
};

exports.create = async (req, res) => {
  if (req.body?.kategori !== undefined) {
    const category = await Category.exists({ _id: req.body.kategori });
    if (!category) {
      throw errorHttp(404, 'Kategori tidak ditemukan');
    }
  }

  const product = await Product.create(req.body ?? {});
  res.status(201).json(product);
};

exports.update = async (req, res) => {
  if (req.body?.kategori !== undefined) {
    const category = await Category.exists({ _id: req.body.kategori });
    if (!category) {
      throw errorHttp(404, 'Kategori tidak ditemukan');
    }
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    req.body ?? {},
    { new: true, runValidators: true }
  );

  if (!product) {
    return res.status(404).json({ message: 'Produk tidak ditemukan' });
  }

  res.json(product);
};

exports.remove = async (req, res) => {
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
};
