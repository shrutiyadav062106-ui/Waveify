import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { run, get } from '../config/db.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'melodify_super_secret_jwt_token_2026_key_for_music_streaming_platform';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'shrutiyadav062106@gmail.com';

const createJWTToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

export const googleLogin = async (req, res) => {
  const { credential, email, name, avatar, isSimulated } = req.body;

  try {
    let userData = null;

    // 1. Check if this is a real Google Sign-In or a simulation
    if (credential && !isSimulated) {
      // Real Google Sign-in token verification via Google API
      // This is a production-ready method that doesn't require local Google SDK packages.
      const googleTokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?id_token=${credential}`;
      const response = await fetch(googleTokenInfoUrl);
      
      if (!response.ok) {
        return res.status(400).json({ error: 'Failed to verify Google credential with Google servers.' });
      }

      const googleUser = await response.json();
      userData = {
        id: `google_${googleUser.sub}`,
        email: googleUser.email,
        name: googleUser.name,
        avatar: googleUser.picture
      };
    } else if (email && name) {
      // Simulated Google sign-in for testing
      userData = {
        id: `sim_${email.replace(/[^a-zA-Z0-9]/g, '_')}`,
        email: email,
        name: name,
        avatar: avatar || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`
      };
    } else {
      return res.status(400).json({ error: 'Invalid authentication parameters.' });
    }

    if (!userData.email) {
      return res.status(400).json({ error: 'Email is required from Google login.' });
    }

    // 2. Determine user's role
    const isSystemAdmin = userData.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    const role = isSystemAdmin ? 'admin' : 'user';

    // 3. Check if user already exists in DB
    let existingUser = await get('SELECT * FROM Users WHERE email = ?', [userData.email]);

    if (existingUser) {
      if (existingUser.status === 'suspended') {
        return res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
      }

      // Update name/avatar/role if changed
      await run(
        'UPDATE Users SET name = ?, avatar = ?, role = ? WHERE email = ?',
        [userData.name, userData.avatar, role, userData.email]
      );
      // Reload updated user
      existingUser = await get('SELECT * FROM Users WHERE email = ?', [userData.email]);
    } else {
      // Create new user
      await run(
        'INSERT INTO Users (id, name, email, avatar, role, status) VALUES (?, ?, ?, ?, ?, ?)',
        [userData.id, userData.name, userData.email, userData.avatar, role, 'active']
      );
      existingUser = {
        id: userData.id,
        name: userData.name,
        email: userData.email,
        avatar: userData.avatar,
        role: role,
        status: 'active',
        createdAt: new Date().toISOString()
      };

      // Create a default notifications message for the new user
      const notifId = `notif_${Date.now()}`;
      await run(
        'INSERT INTO Notifications (id, userId, title, message) VALUES (?, ?, ?, ?)',
        [
          notifId,
          userData.id,
          'Welcome to Melodify! 🎵',
          `Hey ${userData.name}, thanks for joining Melodify! Explore songs, follow your favorite artists, create playlists, and enjoy ad-free music streaming.`
        ]
      );
    }

    // 4. Create and return JWT
    const token = createJWTToken(existingUser);

    res.status(200).json({
      token,
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        avatar: existingUser.avatar,
        role: existingUser.role,
        status: existingUser.status,
        createdAt: existingUser.createdAt
      }
    });
  } catch (error) {
    console.error('Login Endpoint Error:', error);
    res.status(500).json({ error: 'Authentication failed due to a server error.' });
  }
};

export const verifySession = async (req, res) => {
  // session is verified via requireAuth middleware, which sets req.user
  res.status(200).json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      avatar: req.user.avatar,
      role: req.user.role,
      status: req.user.status,
      createdAt: req.user.createdAt
    }
  });
};
