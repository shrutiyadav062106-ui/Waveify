import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { get } from '../config/db.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'melodify_super_secret_jwt_token_2026_key_for_music_streaming_platform';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'shrutiyadav062106@gmail.com';

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authorization token required. Access Denied.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verify user exists in database and get their current status
    const user = await get('SELECT * FROM Users WHERE id = ?', [decoded.id]);
    if (!user) {
      return res.status(401).json({ error: 'User does not exist in database.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
    }

    // Assign decoded user info to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication Error:', error.message);
    return res.status(401).json({ error: 'Invalid or expired authorization token.' });
  }
};

export const requireAdmin = async (req, res, next) => {
  try {
    // requireAuth must be run before requireAdmin to populate req.user
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required before checking admin privileges.' });
    }

    const isAdminEmail = req.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const isAdminRole = req.user.role === 'admin';

    if (isAdminEmail || isAdminRole) {
      // Ensure role is synchronized to admin if their email matches the env variable
      if (!isAdminRole) {
        req.user.role = 'admin';
      }
      next();
    } else {
      return res.status(403).json({ error: 'Access forbidden. Administrator privileges required.' });
    }
  } catch (error) {
    console.error('Admin Check Error:', error.message);
    return res.status(500).json({ error: 'Internal server check failed.' });
  }
};
