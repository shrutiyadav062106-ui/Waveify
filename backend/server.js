import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Database setup
import { initDB } from './config/db.js';
import { seedDatabase } from './config/seed.js';

// Routes
import apiRouter from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Security and utility Middlewares
app.use(helmet({
  crossOriginResourcePolicy: false, // Allows cross-origin audio streaming
  contentSecurityPolicy: false // Simplify local development script loads
}));

// Configure CORS
const allowedOrigins = [
  'http://localhost:5173', // Vite standard dev port
  'http://localhost:3000',
  'http://127.0.0.1:5173'
];

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());

// Set up file upload folders serving
const uploadsDir = join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  message: { error: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api', limiter);

// Register API Routes
app.use('/api', apiRouter);

// Base route for server health check
app.get('/', (req, res) => {
  res.status(200).json({ status: 'healthy', message: 'Melodify API Server is running.' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Global Error:', err.message || err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error occurred.'
  });
});

// Initialize database and start server
const startServer = async () => {
  try {
    // 1. Initialise tables
    await initDB();
    
    // 2. Run Database Seeding
    await seedDatabase();

    // 3. Listen
    app.listen(PORT, () => {
      console.log(`Melodify API server is running in production-ready mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
