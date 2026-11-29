
const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Stock = require('../models/stockModel');

const restoreStock = async (updates) => {
  const results = await Promise.all(
    updates.map((item) =>
      Stock.updateOne(
        { produk: item.productId || item.produk },
        { $inc: { jumlahStok: item.jumlah } }
      )
    )
  );

  if (results.some((result) => result.matchedCount !== 1)) {
    throw new Error('Sebagian stok pesanan tidak ditemukan');
  }
};

exports.getAll = async (req, res) => {
  try {
    const filter = req.user.role === 'admin'
      ? {}
      : { user: req.user.id };

    const orders = await Order.find(filter)
      .populate('user', 'nama email')
      .populate('items.produk');

    res.json(orders);
  } catch (error) {
    console.error('Gagal mengambil daftar pesanan:', error.message);
    res.status(500).json({ message: 'Gagal mengambil daftar pesanan' });
  }
};

exports.getById = async (req, res) => {
  try {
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
  } catch (error) {
    console.error('Gagal mengambil pesanan:', error.message);
    res.status(500).json({ message: 'Gagal mengambil pesanan' });
  }
};

exports.checkout = async (req, res) => {
  const stockUpdates = [];
  let orderCreated = false;

  try {
    const { alamat } = req.body || {};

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
        const error = new Error('Produk di keranjang tidak ditemukan');
        error.status = 400;
        throw error;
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
        const error = new Error(`Stok ${item.produk.namaProduk} tidak mencukupi`);
        error.status = 400;
        throw error;
      }

      stockUpdates.push({ productId: item.produk._id, jumlah: item.jumlah });
      const harga = item.produk.harga;

      totalHarga += harga * item.jumlah;

      orderItems.push({
        produk: item.produk._id,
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
      try {
        await restoreStock(stockUpdates);
      } catch (rollbackError) {
        console.error('Pengembalian stok checkout gagal:', rollbackError.message);
        return res.status(500).json({
          message: 'Checkout gagal dan stok tidak berhasil dikembalikan'
        });
      }
    }

    if (error.status === 400) {
      return res.status(400).json({ message: error.message });
    }

    console.error('Checkout gagal:', error.message);
    res.status(500).json({
      message: orderCreated
        ? 'Pesanan dibuat, tetapi keranjang gagal dikosongkan'
        : 'Checkout gagal'
    });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body || {};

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
      try {
        await restoreStock(order.items);
      } catch (error) {
        console.error('Pengembalian stok pembatalan gagal:', error.message);
        return res.status(500).json({
          message: 'Pesanan dibatalkan, tetapi stok gagal dikembalikan'
        });
      }
    }

    res.json({
      message: 'Status pesanan berhasil diperbarui',
      data: updatedOrder
    });
  } catch (error) {
    console.error('Gagal memperbarui status pesanan:', error.message);
    res.status(500).json({ message: 'Gagal memperbarui status pesanan' });
  }
};
