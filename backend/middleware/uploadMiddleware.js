import multer from 'multer';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const uploadsBase = join(__dirname, '..', 'uploads');
const audioDir = join(uploadsBase, 'audio');
const imagesDir = join(uploadsBase, 'images');

// Ensure directories exist
if (!fs.existsSync(uploadsBase)) fs.mkdirSync(uploadsBase, { recursive: true });
if (!fs.existsSync(audioDir)) fs.mkdirSync(audioDir, { recursive: true });
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

// Define storage engines
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'audio' || file.mimetype.startsWith('audio/')) {
      cb(null, audioDir);
    } else {
      cb(null, imagesDir);
    }
  },
  filename: (req, file, cb) => {
    // Generate unique filename to avoid duplicates
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + extname(file.originalname));
  }
});

// File filters
const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'audio') {
    // Accept audio files only
    const allowedAudioTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/x-m4a'];
    if (allowedAudioTypes.includes(file.mimetype) || file.originalname.endsWith('.mp3') || file.originalname.endsWith('.wav') || file.originalname.endsWith('.m4a') || file.originalname.endsWith('.ogg')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only audio files (MP3, WAV, M4A, OGG) are allowed.'), false);
    }
  } else if (file.fieldname === 'image' || file.fieldname === 'coverImage') {
    // Accept images only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only image files are allowed.'), false);
    }
  } else {
    cb(null, true);
  }
};

// Create Multer instances
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB limit
  }
});
