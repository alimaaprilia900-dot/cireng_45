const multer = require('multer');
const path = require('path');
const fs = require('fs');

const proofDir = path.join(__dirname, '../../public/uploads/proofs');
const menuDir = path.join(__dirname, '../../public/uploads/menus');

[proofDir, menuDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storageProof = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, proofDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `proof-${uniqueSuffix}${ext}`);
  }
});

const storageMenu = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, menuDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `menu-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  }
  cb(new Error('Format berkas tidak diizinkan. Hanya file gambar (JPG, JPEG, PNG, WEBP) yang diperbolehkan.'));
};

const uploadProof = multer({
  storage: storageProof,
  limits: { fileSize: 2 * 1024 * 1024 }, // Maksimal 2MB sesuai standar FR/OWASP
  fileFilter
});

const uploadMenu = multer({
  storage: storageMenu,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter
});

module.exports = { uploadProof, uploadMenu };

