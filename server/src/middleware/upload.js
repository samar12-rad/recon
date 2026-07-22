import multer from 'multer';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { config } from '../config/index.js';

export const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')),
});

export const attachmentUpload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
});
