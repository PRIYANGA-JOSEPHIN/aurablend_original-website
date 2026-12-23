const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const AppError = require("../utils/AppError");

const UPLOAD_DIR = path.join(__dirname, "../../frontend/uploads");

// mime type -> [extension, file signature]
const TYPES = {
  "image/jpeg": ["jpg", [0xff, 0xd8, 0xff]],
  "image/png": ["png", [0x89, 0x50, 0x4e, 0x47]],
  "image/webp": ["webp", [0x52, 0x49, 0x46, 0x46]]
};

// POST /api/admin/upload  (raw image body, max 2 MB)
exports.uploadImage = async (req, res) => {
  const type = TYPES[(req.headers["content-type"] || "").split(";")[0]];
  const file = req.body;

  if (!type || !Buffer.isBuffer(file) || !file.length) {
    throw new AppError("Upload a JPG, PNG or WEBP image (max 2 MB)", 400);
  }
  if (!type[1].every((byte, i) => file[i] === byte)) {
    throw new AppError("File content does not match the image type", 400);
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomBytes(8).toString("hex")}.${type[0]}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file);

  res.status(201).json({ success: true, path: `uploads/${name}` });
};
