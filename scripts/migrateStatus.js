require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Order = require('../models/orderModel');

async function migrateStatus() {
  let exitCode = 0;

  try {
    await connectDB();
    const result = await Order.updateMany(
      { status: 'Dikirim' },
      { $set: { status: 'Siap Diambil' } }
    );

    console.log(`Migrasi selesai: ${result.modifiedCount} pesanan diperbarui.`);
  } catch (error) {
    console.error('Migrasi status gagal:', error.message);
    exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      try {
        await mongoose.disconnect();
      } catch (error) {
        console.error('Koneksi database gagal ditutup:', error.message);
        exitCode = 1;
      }
    }
  }

  process.exitCode = exitCode;
}

migrateStatus();
