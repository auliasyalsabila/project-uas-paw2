
const Transaction = require('../models/transactionModel');
const Order = require('../models/orderModel');
const validateObjectId = require('../middleware/validateObjectId');
const { parsePagination, parseSort } = require('../utils/queryHelper');

exports.getAll = async (req, res) => {
  const filter = {};
  if (req.query.metodePembayaran !== undefined) {
    filter.metodePembayaran = String(req.query.metodePembayaran);
  }
  if (req.query.statusPembayaran !== undefined) {
    filter.statusPembayaran = String(req.query.statusPembayaran);
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query, ['createdAt']);
  const [data, total] = await Promise.all([
    Transaction.find(filter)
      .populate({
        path: 'pesanan',
        populate: { path: 'user', select: 'nama email' }
      })
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Transaction.countDocuments(filter)
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
};

exports.getById = async (req, res) => {
  const transaction = await Transaction.findById(req.params.id)
    .populate({
      path: 'pesanan',
      populate: { path: 'user', select: 'nama email' }
    });

  if (!transaction) {
    return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
  }

  const ownerId = transaction.pesanan && transaction.pesanan.user
    ? transaction.pesanan.user._id.toString()
    : null;

  if (req.user.role !== 'admin' && ownerId !== req.user.id) {
    return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
  }

  res.json(transaction);
};

exports.pay = async (req, res) => {
  const { pesanan, metodePembayaran } = req.body ?? {};

  if (!validateObjectId.isValidObjectId(pesanan)) {
    return res.status(400).json({ message: 'ID tidak valid' });
  }

  if (typeof metodePembayaran !== 'string' || !metodePembayaran.trim()) {
    return res.status(400).json({ message: 'Metode pembayaran wajib diisi' });
  }

  const order = await Order.findById(pesanan);

  if (!order) {
    return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
  }

  if (
    req.user.role !== 'admin' &&
    order.user.toString() !== req.user.id
  ) {
    return res.status(403).json({ message: 'Akses ditolak' });
  }

  const updatedOrder = await Order.findOneAndUpdate(
    { _id: pesanan, status: 'Menunggu Pembayaran' },
    { status: 'Diproses' },
    { new: true }
  );

  if (!updatedOrder) {
    return res.status(400).json({
      message: 'Pesanan tidak dalam status menunggu pembayaran'
    });
  }

  try {
    const transaction = await Transaction.create({
      pesanan,
      metodePembayaran: metodePembayaran.trim(),
      jumlahPembayaran: order.totalHarga,
      statusPembayaran: 'Berhasil',
      tanggalPembayaran: new Date()
    });

    return res.status(201).json({
      message: 'Simulasi pembayaran berhasil',
      data: transaction
    });
  } catch (error) {
    await Order.findOneAndUpdate(
      { _id: pesanan, status: 'Diproses' },
      { status: 'Menunggu Pembayaran' }
    );
    throw error;
  }
};
