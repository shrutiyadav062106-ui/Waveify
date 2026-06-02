import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';

// Controllers
import { 
  googleLogin, 
  verifySession 
} from '../controllers/authController.js';

import { 
  getSongs, 
  getSongById, 
  getFeaturedSongs, 
  getTrendingSongs, 
  getNewReleases, 
  incrementPlayCount, 
  toggleLikeSong, 
  createSong, 
  updateSong, 
  deleteSong 
} from '../controllers/songController.js';

import { 
  getArtists, 
  getArtistById, 
  toggleFollowArtist, 
  createArtist, 
  updateArtist, 
  deleteArtist 
} from '../controllers/artistController.js';

import { 
  getAlbums, 
  getAlbumById, 
  createAlbum, 
  updateAlbum, 
  deleteAlbum 
} from '../controllers/albumController.js';

import { 
  getGenres, 
  getGenreById, 
  createGenre, 
  updateGenre, 
  deleteGenre 
} from '../controllers/genreController.js';

import { 
  getPlaylists, 
  getPlaylistById, 
  createPlaylist, 
  updatePlaylist, 
  deletePlaylist, 
  addSongToPlaylist, 
  removeSongFromPlaylist 
} from '../controllers/playlistController.js';

import { 
  getUserProfile, 
  getUserLibrary, 
  getNotifications, 
  markNotificationsRead, 
  getAllUsers, 
  toggleUserStatus 
} from '../controllers/userController.js';

import { 
  getDashboardStats 
} from '../controllers/analyticsController.js';

const router = Router();

// Optional Auth middleware binder (doesn't block if user isn't logged in, but sets req.user if token valid)
import jwt from 'jsonwebtoken';
import { get } from '../config/db.js';
const JWT_SECRET = process.env.JWT_SECRET || 'melodify_super_secret_jwt_token_2026_key_for_music_streaming_platform';

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await get('SELECT * FROM Users WHERE id = ?', [decoded.id]);
      if (user && user.status !== 'suspended') {
        req.user = user;
      }
    }
  } catch (err) {
    // Ignore invalid tokens and proceed as guest
  }
  next();
};

import { Readable } from 'stream';
import { 
  searchSongs as searchSongsYT, 
  getTrendingSongs as getTrendingSongsYT, 
  getNewReleases as getNewReleasesYT, 
  getAudioStreamUrl 
} from '../services/youtubeService.js';

// ================= AUTH ROUTES =================
router.post('/auth/google', googleLogin);
router.get('/auth/verify', requireAuth, verifySession);

// ================= SONG ROUTES =================
router.get('/songs', optionalAuth, async (req, res, next) => {
  if (req.query.search) {
    try {
      const results = await searchSongsYT(req.query.search);
      return res.status(200).json(results);
    } catch (err) {
      console.error('Search query failed:', err.message);
      return res.status(500).json({ error: 'Failed to search tracks.' });
    }
  }
  return getSongs(req, res, next);
});

router.get('/songs/featured', optionalAuth, async (req, res) => {
  try {
    const songs = await searchSongsYT('lofi study beats');
    res.status(200).json(songs.slice(0, 8));
  } catch (err) {
    console.error('Featured tracks fetch failed:', err.message);
    res.status(500).json({ error: 'Failed to get featured songs.' });
  }
});

router.get('/songs/trending', optionalAuth, async (req, res) => {
  try {
    const songs = await getTrendingSongsYT();
    res.status(200).json(songs);
  } catch (err) {
    console.error('Trending tracks fetch failed:', err.message);
    res.status(500).json({ error: 'Failed to get trending songs.' });
  }
});

router.get('/songs/new', optionalAuth, async (req, res) => {
  try {
    const songs = await getNewReleasesYT();
    res.status(200).json(songs);
  } catch (err) {
    console.error('New releases fetch failed:', err.message);
    res.status(500).json({ error: 'Failed to get new releases.' });
  }
});

router.get('/songs/stream/:id', async (req, res) => {
  try {
    const streamUrl = await getAudioStreamUrl(req.params.id);
    if (!streamUrl.startsWith('http')) {
      // Return local fallback file
      return res.sendFile(streamUrl);
    }

    const headers = {};
    if (req.headers.range) {
      headers['Range'] = req.headers.range;
    }

    const response = await fetch(streamUrl, { headers });

    res.status(response.status);
    for (const [key, value] of response.headers.entries()) {
      if (['content-type', 'content-length', 'content-range', 'accept-ranges'].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    }

    Readable.fromWeb(response.body).pipe(res);
  } catch (err) {
    console.error('Streaming proxy error:', err.message);
    try {
      const fallbackPath = await getAudioStreamUrl('fallback');
      res.sendFile(fallbackPath);
    } catch (e) {
      res.status(500).json({ error: 'Failed to stream audio.' });
    }
  }
});

router.get('/songs/:id', optionalAuth, getSongById);
router.post('/songs/:id/play', optionalAuth, incrementPlayCount);
router.post('/songs/:id/like', requireAuth, toggleLikeSong);

// Admin Song Operations
router.post(
  '/songs', 
  requireAuth, 
  requireAdmin, 
  upload.fields([
    { name: 'audio', maxCount: 1 }, 
    { name: 'coverImage', maxCount: 1 }
  ]), 
  createSong
);
router.put(
  '/songs/:id', 
  requireAuth, 
  requireAdmin, 
  upload.fields([
    { name: 'audio', maxCount: 1 }, 
    { name: 'coverImage', maxCount: 1 }
  ]), 
  updateSong
);
router.delete('/songs/:id', requireAuth, requireAdmin, deleteSong);

// ================= ARTIST ROUTES =================
router.get('/artists', getArtists);
router.get('/artists/:id', optionalAuth, getArtistById);
router.post('/artists/:id/follow', requireAuth, toggleFollowArtist);

// Admin Artist Operations
router.post('/artists', requireAuth, requireAdmin, upload.single('image'), createArtist);
router.put('/artists/:id', requireAuth, requireAdmin, upload.single('image'), updateArtist);
router.delete('/artists/:id', requireAuth, requireAdmin, deleteArtist);

// ================= ALBUM ROUTES =================
router.get('/albums', getAlbums);
router.get('/albums/:id', optionalAuth, getAlbumById);

// Admin Album Operations
router.post('/albums', requireAuth, requireAdmin, upload.single('coverImage'), createAlbum);
router.put('/albums/:id', requireAuth, requireAdmin, upload.single('coverImage'), updateAlbum);
router.delete('/albums/:id', requireAuth, requireAdmin, deleteAlbum);

// ================= GENRE ROUTES =================
router.get('/genres', getGenres);
router.get('/genres/:id', optionalAuth, getGenreById);

// Admin Genre Operations
router.post('/genres', requireAuth, requireAdmin, upload.single('image'), createGenre);
router.put('/genres/:id', requireAuth, requireAdmin, upload.single('image'), updateGenre);
router.delete('/genres/:id', requireAuth, requireAdmin, deleteGenre);

// ================= PLAYLIST ROUTES =================
router.get('/playlists', optionalAuth, getPlaylists);
router.get('/playlists/:id', optionalAuth, getPlaylistById);
router.post('/playlists', requireAuth, upload.single('coverImage'), createPlaylist);
router.put('/playlists/:id', requireAuth, upload.single('coverImage'), updatePlaylist);
router.delete('/playlists/:id', requireAuth, deletePlaylist);
router.post('/playlists/:playlistId/songs', requireAuth, addSongToPlaylist);
router.delete('/playlists/:playlistId/songs/:songId', requireAuth, removeSongFromPlaylist);

// ================= USER ROUTES =================
router.get('/users/profile', requireAuth, getUserProfile);
router.get('/users/library', requireAuth, getUserLibrary);
router.get('/users/notifications', requireAuth, getNotifications);
router.post('/users/notifications/read', requireAuth, markNotificationsRead);

// Admin User Operations
router.get('/users', requireAuth, requireAdmin, getAllUsers);
router.put('/users/:id/status', requireAuth, requireAdmin, toggleUserStatus);

// ================= ANALYTICS ROUTES =================
router.get('/analytics/dashboard', requireAuth, requireAdmin, getDashboardStats);

export default router;
