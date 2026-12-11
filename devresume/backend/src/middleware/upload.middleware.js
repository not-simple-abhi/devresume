import multer from 'multer';
import path from 'path';
import { config } from '../config/env.js';
import { allowedResumeFormats, resumeExtensions } from '../parsers/resumeFormats.js';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (resumeExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error(`Choose ${allowedResumeFormats}.`), { statusCode: 400 }));
  }
};

export const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.maxFileSize, fieldSize: 48000 },
});
