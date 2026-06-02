import { run, get, query } from '../config/db.js';
import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper to remove files if DB operation fails
const deleteFile = (relativePath) => {
  if (!relativePath) return;
  const fullPath = join(__dirname, '..', relativePath);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (err) {
      console.error(`Failed to delete file: ${fullPath}`, err.message);
    }
  }
};

export const getSongs = async (req, res) => {
  const { artistId, albumId, genreId, search, limit } = req.query;
  const currentUserId = req.user ? req.user.id : null;
  const isAdmin = req.user && req.user.role === 'admin';

  try {
    let sql = `
      SELECT s.*, 
             a.name as artistName, a.image as artistImage,
             al.title as albumTitle, al.coverImage as albumCover,
             g.name as genreName
      FROM Songs s
      LEFT JOIN Artists a ON s.artistId = a.id
      LEFT JOIN Albums al ON s.albumId = al.id
      LEFT JOIN Genres g ON s.genreId = g.id
      WHERE 1=1
    `;
    const params = [];

    // Filter by published unless admin
    if (!isAdmin) {
      sql += ' AND s.isPublished = 1';
    }

    if (artistId) {
      sql += ' AND s.artistId = ?';
      params.push(artistId);
    }
    if (albumId) {
      sql += ' AND s.albumId = ?';
      params.push(albumId);
    }
    if (genreId) {
      sql += ' AND s.genreId = ?';
      params.push(genreId);
    }
    if (search) {
      sql += ' AND (s.title LIKE ? OR a.name LIKE ? OR al.title LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    sql += ' ORDER BY s.createdAt DESC';

    if (limit) {
      sql += ' LIMIT ?';
      params.push(parseInt(limit));
    }

    const songs = await query(sql, params);

    // If logged in, fetch which songs are liked
    if (currentUserId && songs.length > 0) {
      const likedSongIds = await query(
        'SELECT songId FROM Likes WHERE userId = ?',
        [currentUserId]
      );
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      songs.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    } else {
      songs.forEach(song => {
        song.isLiked = 0;
      });
    }

    res.status(200).json(songs);
  } catch (error) {
    console.error('getSongs Error:', error);
    res.status(500).json({ error: 'Failed to retrieve songs.' });
  }
};

export const getSongById = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const song = await get(
      `SELECT s.*, 
              a.name as artistName, a.image as artistImage,
              al.title as albumTitle, al.coverImage as albumCover,
              g.name as genreName
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       LEFT JOIN Genres g ON s.genreId = g.id
       WHERE s.id = ?`,
      [id]
    );

    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    if (currentUserId) {
      const like = await get('SELECT 1 FROM Likes WHERE userId = ? AND songId = ?', [currentUserId, id]);
      song.isLiked = like ? 1 : 0;
    } else {
      song.isLiked = 0;
    }

    res.status(200).json(song);
  } catch (error) {
    console.error('getSongById Error:', error);
    res.status(500).json({ error: 'Failed to retrieve song details.' });
  }
};

export const getFeaturedSongs = async (req, res) => {
  const currentUserId = req.user ? req.user.id : null;
  try {
    // Return random set of 8 songs or top liked
    const songs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle 
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       WHERE s.isPublished = 1
       ORDER BY s.likesCount DESC, s.playCount DESC 
       LIMIT 8`
    );

    if (currentUserId && songs.length > 0) {
      const likedSongIds = await query('SELECT songId FROM Likes WHERE userId = ?', [currentUserId]);
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      songs.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    }

    res.status(200).json(songs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get featured songs.' });
  }
};

export const getTrendingSongs = async (req, res) => {
  const currentUserId = req.user ? req.user.id : null;
  try {
    const songs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle 
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       WHERE s.isPublished = 1
       ORDER BY s.playCount DESC 
       LIMIT 10`
    );

    if (currentUserId && songs.length > 0) {
      const likedSongIds = await query('SELECT songId FROM Likes WHERE userId = ?', [currentUserId]);
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      songs.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    }

    res.status(200).json(songs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get trending songs.' });
  }
};

export const getNewReleases = async (req, res) => {
  const currentUserId = req.user ? req.user.id : null;
  try {
    const songs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle 
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       WHERE s.isPublished = 1
       ORDER BY s.createdAt DESC 
       LIMIT 10`
    );

    if (currentUserId && songs.length > 0) {
      const likedSongIds = await query('SELECT songId FROM Likes WHERE userId = ?', [currentUserId]);
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      songs.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    }

    res.status(200).json(songs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get new releases.' });
  }
};

export const incrementPlayCount = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const song = await get('SELECT * FROM Songs WHERE id = ?', [id]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    // Increment play count
    await run('UPDATE Songs SET playCount = playCount + 1 WHERE id = ?', [id]);

    // Record in history
    await run(
      'INSERT INTO ListeningHistory (userId, songId) VALUES (?, ?)',
      [currentUserId, id]
    );

    res.status(200).json({ success: true, playCount: song.playCount + 1 });
  } catch (error) {
    console.error('incrementPlayCount Error:', error);
    res.status(500).json({ error: 'Failed to log play.' });
  }
};

export const toggleLikeSong = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const song = await get('SELECT * FROM Songs WHERE id = ?', [id]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    const like = await get('SELECT 1 FROM Likes WHERE userId = ? AND songId = ?', [userId, id]);

    if (like) {
      // Unlike
      await run('DELETE FROM Likes WHERE userId = ? AND songId = ?', [userId, id]);
      await run('UPDATE Songs SET likesCount = MAX(0, likesCount - 1) WHERE id = ?', [id]);
      res.status(200).json({ liked: false, likesCount: Math.max(0, song.likesCount - 1) });
    } else {
      // Like
      await run('INSERT INTO Likes (userId, songId) VALUES (?, ?)', [userId, id]);
      await run('UPDATE Songs SET likesCount = likesCount + 1 WHERE id = ?', [id]);
      res.status(200).json({ liked: true, likesCount: song.likesCount + 1 });
    }
  } catch (error) {
    console.error('toggleLikeSong Error:', error);
    res.status(500).json({ error: 'Failed to toggle like on song.' });
  }
};

// ================= ADMIN CONTROLLERS =================

export const createSong = async (req, res) => {
  const { title, artistId, albumId, genreId, duration, isPublished } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Song title is required.' });
  }

  // Check files
  const audioFile = req.files?.['audio']?.[0];
  const coverImageFile = req.files?.['coverImage']?.[0];

  if (!audioFile) {
    return res.status(400).json({ error: 'Audio file is required for a new song.' });
  }

  const audioUrl = `/uploads/audio/${audioFile.filename}`;
  const coverImage = coverImageFile 
    ? `/uploads/images/${coverImageFile.filename}` 
    : '/uploads/images/default_cover.png'; // Fallback or provided url

  const songId = `song_${Date.now()}`;
  const durVal = duration ? parseInt(duration) : 0;
  const isPubVal = isPublished !== undefined ? (isPublished === 'true' || isPublished === '1' || isPublished === 1 ? 1 : 0) : 1;

  try {
    await run(
      `INSERT INTO Songs (id, title, audioUrl, coverImage, duration, artistId, albumId, genreId, isPublished)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [songId, title, audioUrl, coverImage, durVal, artistId || null, albumId || null, genreId || null, isPubVal]
    );

    // Notify users about a new release if published
    if (isPubVal && artistId) {
      const artist = await get('SELECT name FROM Artists WHERE id = ?', [artistId]);
      if (artist) {
        // Find users following this artist
        const followers = await query('SELECT userId FROM Follows WHERE artistId = ?', [artistId]);
        for (const follower of followers) {
          await run(
            'INSERT INTO Notifications (id, userId, title, message) VALUES (?, ?, ?, ?)',
            [
              `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              follower.userId,
              'New Release! 🚀',
              `"${title}" by ${artist.name} is now streaming. Listen now!`
            ]
          );
        }
      }
    }

    const createdSong = await get('SELECT * FROM Songs WHERE id = ?', [songId]);
    res.status(201).json(createdSong);
  } catch (error) {
    console.error('createSong Error:', error);
    // Cleanup files if db insertion failed
    deleteFile(audioUrl);
    if (coverImageFile) deleteFile(coverImage);
    res.status(500).json({ error: 'Failed to create song record in database.' });
  }
};

export const updateSong = async (req, res) => {
  const { id } = req.params;
  const { title, artistId, albumId, genreId, duration, isPublished } = req.body;

  try {
    const existingSong = await get('SELECT * FROM Songs WHERE id = ?', [id]);
    if (!existingSong) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    let audioUrl = existingSong.audioUrl;
    let coverImage = existingSong.coverImage;

    const audioFile = req.files?.['audio']?.[0];
    const coverImageFile = req.files?.['coverImage']?.[0];

    // If new files uploaded, delete old files
    if (audioFile) {
      deleteFile(existingSong.audioUrl);
      audioUrl = `/uploads/audio/${audioFile.filename}`;
    }
    if (coverImageFile) {
      if (existingSong.coverImage && existingSong.coverImage !== '/uploads/images/default_cover.png') {
        deleteFile(existingSong.coverImage);
      }
      coverImage = `/uploads/images/${coverImageFile.filename}`;
    }

    const durVal = duration !== undefined ? parseInt(duration) : existingSong.duration;
    const isPubVal = isPublished !== undefined 
      ? (isPublished === 'true' || isPublished === '1' || isPublished === 1 || isPublished === true ? 1 : 0) 
      : existingSong.isPublished;

    await run(
      `UPDATE Songs 
       SET title = ?, artistId = ?, albumId = ?, genreId = ?, duration = ?, isPublished = ?, audioUrl = ?, coverImage = ?
       WHERE id = ?`,
      [
        title || existingSong.title,
        artistId !== undefined ? (artistId === '' ? null : artistId) : existingSong.artistId,
        albumId !== undefined ? (albumId === '' ? null : albumId) : existingSong.albumId,
        genreId !== undefined ? (genreId === '' ? null : genreId) : existingSong.genreId,
        durVal,
        isPubVal,
        audioUrl,
        coverImage,
        id
      ]
    );

    const updatedSong = await get('SELECT * FROM Songs WHERE id = ?', [id]);
    res.status(200).json(updatedSong);
  } catch (error) {
    console.error('updateSong Error:', error);
    res.status(500).json({ error: 'Failed to update song.' });
  }
};

export const deleteSong = async (req, res) => {
  const { id } = req.params;

  try {
    const song = await get('SELECT * FROM Songs WHERE id = ?', [id]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    // Delete static files
    deleteFile(song.audioUrl);
    if (song.coverImage && song.coverImage !== '/uploads/images/default_cover.png') {
      deleteFile(song.coverImage);
    }

    // Delete record from DB
    await run('DELETE FROM Songs WHERE id = ?', [id]);

    res.status(200).json({ success: true, message: 'Song deleted successfully.' });
  } catch (error) {
    console.error('deleteSong Error:', error);
    res.status(500).json({ error: 'Failed to delete song.' });
  }
};
