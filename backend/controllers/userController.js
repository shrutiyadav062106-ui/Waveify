import { run, get, query } from '../config/db.js';

export const getUserProfile = async (req, res) => {
  res.status(200).json(req.user);
};

export const getUserLibrary = async (req, res) => {
  const userId = req.user.id;

  try {
    // 1. Liked songs
    const likedSongs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle, g.name as genreName 
       FROM Songs s
       INNER JOIN Likes l ON s.id = l.songId
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       LEFT JOIN Genres g ON s.genreId = g.id
       WHERE l.userId = ? AND s.isPublished = 1
       ORDER BY l.likedAt DESC`,
      [userId]
    );
    likedSongs.forEach(song => { song.isLiked = 1; });

    // 2. Followed artists
    const followedArtists = await query(
      `SELECT a.* 
       FROM Artists a
       INNER JOIN Follows f ON a.id = f.artistId
       WHERE f.userId = ?
       ORDER BY f.followedAt DESC`,
      [userId]
    );
    followedArtists.forEach(artist => { artist.isFollowing = 1; });

    // 3. User playlists
    const playlists = await query(
      `SELECT p.*, u.name as ownerName 
       FROM Playlists p
       LEFT JOIN Users u ON p.ownerId = u.id
       WHERE p.ownerId = ?
       ORDER BY p.createdAt DESC`,
      [userId]
    );

    // 4. Recently played (Listening History - last 20 unique songs)
    const recentlyPlayed = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle, max(h.streamedAt) as lastStreamed
       FROM Songs s
       INNER JOIN ListeningHistory h ON s.id = h.songId
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       WHERE h.userId = ? AND s.isPublished = 1
       GROUP BY s.id
       ORDER BY lastStreamed DESC
       LIMIT 20`,
      [userId]
    );

    // Fetch liked flags for recently played
    if (recentlyPlayed.length > 0) {
      const likedSongIds = await query('SELECT songId FROM Likes WHERE userId = ?', [userId]);
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      recentlyPlayed.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    }

    res.status(200).json({
      likedSongs,
      followedArtists,
      playlists,
      recentlyPlayed
    });
  } catch (error) {
    console.error('getUserLibrary Error:', error);
    res.status(500).json({ error: 'Failed to retrieve library data.' });
  }
};

export const getNotifications = async (req, res) => {
  const userId = req.user.id;
  try {
    const notifications = await query(
      'SELECT * FROM Notifications WHERE userId = ? ORDER BY createdAt DESC LIMIT 50',
      [userId]
    );
    res.status(200).json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve notifications.' });
  }
};

export const markNotificationsRead = async (req, res) => {
  const userId = req.user.id;
  try {
    await run('UPDATE Notifications SET read = 1 WHERE userId = ?', [userId]);
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notifications.' });
  }
};

// ================= ADMIN CONTROLLERS =================

export const getAllUsers = async (req, res) => {
  try {
    const users = await query('SELECT * FROM Users ORDER BY createdAt DESC');
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve users.' });
  }
};

export const toggleUserStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'active' or 'suspended'

  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot suspend or modify your own account status.' });
  }

  if (status !== 'active' && status !== 'suspended') {
    return res.status(400).json({ error: 'Invalid status value. Must be active or suspended.' });
  }

  try {
    const targetUser = await get('SELECT * FROM Users WHERE id = ?', [id]);
    if (!targetUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Check if target is admin (never allow suspending admin unless env overrides)
    if (targetUser.role === 'admin') {
      return res.status(403).json({ error: 'Cannot suspend other administrators.' });
    }

    await run('UPDATE Users SET status = ? WHERE id = ?', [status, id]);
    res.status(200).json({ success: true, userId: id, status });
  } catch (error) {
    console.error('toggleUserStatus Error:', error);
    res.status(500).json({ error: 'Failed to update user status.' });
  }
};
