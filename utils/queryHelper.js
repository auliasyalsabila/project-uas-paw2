const { errorHttp } = require('../middlewares/errorHandler');

const angkaAman = (nilai, bawaan, min, maks) => {
  const angka = parseInt(nilai, 10);
  if (Number.isNaN(angka)) {
    return bawaan;
  }
  return Math.min(Math.max(angka, min), maks);
};

const parsePagination = (query) => {
  const page = angkaAman(query.page, 1, 1, Number.MAX_SAFE_INTEGER);
  const limit = angkaAman(query.limit, 10, 1, 50);
  return { page, limit, skip: (page - 1) * limit };
};

const parseSort = (query, fieldBoleh, bawaan = '-createdAt') => {
  const sortQuery = String(query.sort || bawaan);
  const descending = sortQuery.startsWith('-');
  const field = descending ? sortQuery.slice(1) : sortQuery;

  if (!fieldBoleh.includes(field)) {
    throw errorHttp(400, `sort hanya boleh: ${fieldBoleh.join(', ')}`);
  }

  return { [field]: descending ? -1 : 1, _id: 1 };
};

const parseFields = (query, fieldBoleh) => {
  if (query.fields === undefined) {
    return '';
  }

  const fields = String(query.fields)
    .split(',')
    .map((field) => field.trim());

  if (fields.some((field) => !fieldBoleh.includes(field))) {
    throw errorHttp(400, `fields hanya boleh: ${fieldBoleh.join(', ')}`);
  }

  return fields.join(' ');
};

module.exports = { angkaAman, parsePagination, parseSort, parseFields };
