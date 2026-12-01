const errorHttp = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const notFoundHandler = (req, res, next) => {
  next(errorHttp(404, `Rute ${req.method} ${req.originalUrl} tidak ditemukan`));
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Format JSON tidak valid' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      message: `Nilai '${err.value}' tidak valid untuk field ${err.path}`
    });
  }

  if (err.name === 'ValidationError') {
    const detail = Object.values(err.errors).map((error) =>
      error.name === 'CastError'
        ? `Nilai untuk ${error.path} tidak valid`
        : error.message
    );
    return res.status(400).json({ message: 'Data tidak valid', detail });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    return res.status(409).json({ message: `Nilai ${field} sudah dipakai` });
  }

  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }

  console.error(err);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server' });
};

module.exports = { errorHttp, notFoundHandler, errorHandler };
