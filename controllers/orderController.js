
const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Stock = require('../models/stockModel');
const { errorHttp } = require('../middleware/errorHandler');
const { parsePagination, parseSort } = require('../utils/queryHelper');

const restoreStock = async (updates) => {
  for (const item of updates) {
    const productId = item.productId || item.produk;
    const result = await Stock.updateOne(
      { produk: productId },
      { $inc: { jumlahStok: item.jumlah } }
    );

    if (result.matchedCount === 0) {
      console.warn(`Stok produk tidak ditemukan saat restorasi: ${productId}`);
    }
  }
};

exports.getAll = async (req, res) => {
  const filter = req.user.role === 'admin'
    ? {}
    : { user: req.user.id };

  if (req.query.status !== undefined) {
    const status = String(req.query.status);
    const statusBoleh = [
      'Menunggu Pembayaran', 'Diproses', 'Siap Diambil', 'Selesai', 'Dibatalkan'
    ];
    if (!statusBoleh.includes(status)) {
      throw errorHttp(400, `status hanya boleh: ${statusBoleh.join(', ')}`);
    }
    filter.status = status;
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query, ['createdAt', 'totalHarga']);
  const [data, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'nama email')
      .populate('items.produk')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter)
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
};

exports.getById = async (req, res) => {
  const filter = req.user.role === 'admin'
    ? { _id: req.params.id }
    : { _id: req.params.id, user: req.user.id };

  const order = await Order.findOne(filter)
    .populate('items.produk')
    .populate('user', 'nama email');

  if (!order) {
    return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
  }

  res.json(order);
};

exports.checkout = async (req, res) => {
  const stockUpdates = [];
  let orderCreated = false;

  try {
    const { alamat } = req.body ?? {};

    if (typeof alamat !== 'string' || !alamat.trim()) {
      return res.status(400).json({ message: 'Alamat wajib diisi' });
    }

    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.produk');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Keranjang masih kosong' });
    }

    let totalHarga = 0;
    const orderItems = [];

    for (const item of cart.items) {
      if (!item.produk) {
        throw errorHttp(400, 'Produk di keranjang tidak ditemukan');
      }

      const stock = await Stock.findOneAndUpdate(
        {
          produk: item.produk._id,
          jumlahStok: { $gte: item.jumlah }
        },
        { $inc: { jumlahStok: -item.jumlah } },
        { new: true }
      );

      if (!stock) {
        throw errorHttp(400, `Stok ${item.produk.namaProduk} tidak mencukupi`);
      }

      stockUpdates.push({ productId: item.produk._id, jumlah: item.jumlah });
      const harga = item.produk.harga;

      totalHarga += harga * item.jumlah;

      orderItems.push({
        produk: item.produk._id,
        namaProduk: item.produk.namaProduk,
        gambar: item.produk.gambar,
        jumlah: item.jumlah,
        harga
      });
    }

    const order = await Order.create({
      user: req.user.id,
      items: orderItems,
      totalHarga,
      alamat: alamat.trim()
    });
    orderCreated = true;

    const cartUpdate = await Cart.updateOne(
      { _id: cart._id },
      { $set: { items: [] } }
    );

    if (cartUpdate.matchedCount !== 1) {
      throw new Error('Keranjang tidak ditemukan setelah pesanan dibuat');
    }

    res.status(201).json({
      message: 'Checkout berhasil',
      data: order
    });
  } catch (error) {
    if (!orderCreated && stockUpdates.length > 0) {
      await restoreStock(stockUpdates);
    }

    if (orderCreated && error.status === undefined) {
      throw errorHttp(500, 'Pesanan dibuat, tetapi keranjang gagal dikosongkan');
    }
    throw error;
  }
};

exports.updateStatus = async (req, res) => {
  const { status } = req.body ?? {};

  if (!status) {
    return res.status(400).json({ message: 'Status pesanan wajib diisi' });
  }

  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
  }

  const transitions = {
    'Menunggu Pembayaran': ['Dibatalkan'],
    Diproses: ['Siap Diambil', 'Dibatalkan'],
    'Siap Diambil': ['Selesai'],
    Selesai: [],
    Dibatalkan: []
  };

  if (!transitions[order.status]?.includes(status)) {
    return res.status(400).json({
      message: `Transisi status tidak valid: ${order.status} ke ${status}`
    });
  }

  const updatedOrder = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { status },
    { new: true, runValidators: true }
  );

  if (!updatedOrder) {
    const latestOrder = await Order.findById(req.params.id);
    if (!latestOrder) {
      return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
    }

    return res.status(400).json({
      message: `Transisi status tidak valid: ${latestOrder.status} ke ${status}`
    });
  }

  if (status === 'Dibatalkan') {
    await restoreStock(order.items);
  }

  res.json({
    message: 'Status pesanan berhasil diperbarui',
    data: updatedOrder
  });
};
