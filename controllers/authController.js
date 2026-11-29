
const User = require('../models/userModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validateRegister, validateLogin } = require('../config/validation');

exports.register = async (req, res) => {
  const { error, value } = validateRegister(req.body);

  if (error) {
    return res.status(400).json({
      status: 400,
      message: error.details[0].message
    });
  }

  try {
    const { nama, email, password } = value;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      nama,
      email,
      password: hashedPassword
    });

    res.status(201).json({
      message: 'Registrasi berhasil',
      data: {
        id: user._id,
        nama: user.nama,
        email: user.email
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    console.error('Registrasi gagal:', error.message);
    res.status(500).json({ message: 'Registrasi gagal' });
  }
};

exports.login = async (req, res) => {
  const { error, value } = validateLogin(req.body);

  if (error) {
    return res.status(400).json({
      status: 400,
      message: error.details[0].message
    });
  }

  try {
    const { email, password } = value;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    res.json({
      message: 'Login berhasil',
      token,
      data: {
        id: user._id,
        nama: user.nama,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login gagal:', error.message);
    res.status(500).json({ message: 'Login gagal' });
  }
};
