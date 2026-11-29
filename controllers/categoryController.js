
const Category = require('../models/categoryModel');
const Product = require('../models/productModel');

exports.getAll = async (req, res) => {
  try {
    const categories = await Category.find();
    res.json(categories);
  } catch (error) {
    console.error('Gagal mengambil daftar kategori:', error.message);
    res.status(500).json({ message: 'Gagal mengambil daftar kategori' });
  }
};

exports.getById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    res.json(category);
  } catch (error) {
    console.error('Gagal mengambil kategori:', error.message);
    res.status(500).json({ message: 'Gagal mengambil kategori' });
  }
};

exports.create = async (req, res) => {
  try {
    const category = await Category.create(req.body || {});
    res.status(201).json(category);
  } catch (error) {
    console.error('Gagal menambahkan kategori:', error.message);
    res.status(400).json({ message: 'Data kategori tidak valid' });
  }
};

exports.update = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      req.body || {},
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }

    res.json(category);
  } catch (error) {
    console.error('Gagal memperbarui kategori:', error.message);
    res.status(400).json({ message: 'Data kategori tidak valid' });
  }
};

exports.remove = async (req, res) => {
  try {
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
  } catch (error) {
    console.error('Gagal menghapus kategori:', error.message);
    res.status(500).json({ message: 'Gagal menghapus kategori' });
  }
};
