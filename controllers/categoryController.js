
const Category = require('../models/categoryModel');
const Product = require('../models/productModel');

exports.getAll = async (req, res) => {
  const categories = await Category.find();
  res.json(categories);
};

exports.getById = async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  }

  res.json(category);
};

exports.create = async (req, res) => {
  const category = await Category.create(req.body ?? {});
  res.status(201).json(category);
};

exports.update = async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    req.body ?? {},
    { new: true, runValidators: true }
  );

  if (!category) {
    return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  }

  res.json(category);
};

exports.remove = async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return res.status(404).json({ message: 'Kategori tidak ditemukan' });
  }

  const categoryUsed = await Product.exists({ kategori: category._id });
  if (categoryUsed) {
    return res.status(400).json({
      message: 'Kategori masih dipakai oleh produk'
    });
  }

  await category.deleteOne();
  res.json({ message: 'Kategori berhasil dihapus' });
};
