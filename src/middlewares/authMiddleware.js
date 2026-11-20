const requireAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  return res.status(401).json({
    success: false,
    message: 'Akses ditolak. Silakan login sebagai penjual/admin terlebih dahulu.'
  });
};

module.exports = { requireAdmin };

