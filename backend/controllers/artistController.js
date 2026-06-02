import { run, get, query } from '../config/db.js';
import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

export const getArtists = async (req, res) => {
  try {
    const artists = await query('SELECT * FROM Artists ORDER BY name ASC');
    res.status(200).json(artists);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve artists.' });
  }
};

export const getArtistById = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const artist = await get('SELECT * FROM Artists WHERE id = ?', [id]);
    if (!artist) {
      return res.status(404).json({ error: 'Artist not found.' });
    }

    // Check if current user follows this artist
    if (currentUserId) {
      const follow = await get('SELECT 1 FROM Follows WHERE userId = ? AND artistId = ?', [currentUserId, id]);
      artist.isFollowing = follow ? 1 : 0;
    } else {
      artist.isFollowing = 0;
    }

    // Get songs by this artist
    const songs = await query(
      `SELECT s.*, al.title as albumTitle, g.name as genreName 
       FROM Songs s 
       LEFT JOIN Albums al ON s.albumId = al.id 
       LEFT JOIN Genres g ON s.genreId = g.id 
       WHERE s.artistId = ? AND s.isPublished = 1 
       ORDER BY s.playCount DESC`,
      [id]
    );

    // Get albums by this artist
    const albums = await query('SELECT * FROM Albums WHERE artistId = ? ORDER BY releaseDate DESC', [id]);

    // Apply like status on songs if user is logged in
    if (currentUserId && songs.length > 0) {
      const likedSongIds = await query('SELECT songId FROM Likes WHERE userId = ?', [currentUserId]);
      const likedSet = new Set(likedSongIds.map(l => l.songId));
      songs.forEach(song => {
        song.isLiked = likedSet.has(song.id) ? 1 : 0;
      });
    } else {
      songs.forEach(song => { song.isLiked = 0; });
    }

    res.status(200).json({
      artist,
      songs,
      albums
    });
  } catch (error) {
    console.error('getArtistById Error:', error);
    res.status(500).json({ error: 'Failed to retrieve artist details.' });
  }
};

export const toggleFollowArtist = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const artist = await get('SELECT * FROM Artists WHERE id = ?', [id]);
    if (!artist) {
      return res.status(404).json({ error: 'Artist not found.' });
    }

    const follow = await get('SELECT 1 FROM Follows WHERE userId = ? AND artistId = ?', [userId, id]);

    if (follow) {
      // Unfollow
      await run('DELETE FROM Follows WHERE userId = ? AND artistId = ?', [userId, id]);
      await run('UPDATE Artists SET followersCount = MAX(0, followersCount - 1) WHERE id = ?', [id]);
      res.status(200).json({ followed: false, followersCount: Math.max(0, artist.followersCount - 1) });
    } else {
      // Follow
      await run('INSERT INTO Follows (userId, artistId) VALUES (?, ?)', [userId, id]);
      await run('UPDATE Artists SET followersCount = followersCount + 1 WHERE id = ?', [id]);
      
      // Notify user of new release or updates (log notification)
      const notifId = `notif_${Date.now()}`;
      await run(
        'INSERT INTO Notifications (id, userId, title, message) VALUES (?, ?, ?, ?)',
        [
          notifId,
          userId,
          `Followed ${artist.name}! 🌟`,
          `You'll now receive updates when ${artist.name} drops new music.`
        ]
      );

      res.status(200).json({ followed: true, followersCount: artist.followersCount + 1 });
    }
  } catch (error) {
    console.error('toggleFollowArtist Error:', error);
    res.status(500).json({ error: 'Failed to toggle follow.' });
  }
};

// ================= ADMIN CONTROLLERS =================

export const createArtist = async (req, res) => {
  const { name, bio, isVerified } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Artist name is required.' });
  }

  const imageFile = req.file;
  const image = imageFile ? `/uploads/images/${imageFile.filename}` : '/uploads/images/default_artist.png';
  const artistId = `artist_${Date.now()}`;
  const verifiedVal = isVerified === 'true' || isVerified === '1' || isVerified === 1 ? 1 : 0;

  try {
    await run(
      'INSERT INTO Artists (id, name, bio, image, isVerified) VALUES (?, ?, ?, ?, ?)',
      [artistId, name, bio || '', image, verifiedVal]
    );

    const createdArtist = await get('SELECT * FROM Artists WHERE id = ?', [artistId]);
    res.status(201).json(createdArtist);
  } catch (error) {
    console.error('createArtist Error:', error);
    if (imageFile) deleteFile(image);
    res.status(500).json({ error: 'Failed to create artist.' });
  }
};

export const updateArtist = async (req, res) => {
  const { id } = req.params;
  const { name, bio, isVerified } = req.body;

  try {
    const existingArtist = await get('SELECT * FROM Artists WHERE id = ?', [id]);
    if (!existingArtist) {
      return res.status(404).json({ error: 'Artist not found.' });
    }

    let image = existingArtist.image;
    const imageFile = req.file;

    if (imageFile) {
      if (existingArtist.image && existingArtist.image !== '/uploads/images/default_artist.png') {
        deleteFile(existingArtist.image);
      }
      image = `/uploads/images/${imageFile.filename}`;
    }

    const verifiedVal = isVerified !== undefined 
      ? (isVerified === 'true' || isVerified === '1' || isVerified === 1 || isVerified === true ? 1 : 0)
      : existingArtist.isVerified;

    await run(
      'UPDATE Artists SET name = ?, bio = ?, image = ?, isVerified = ? WHERE id = ?',
      [name || existingArtist.name, bio !== undefined ? bio : existingArtist.bio, image, verifiedVal, id]
    );

    const updatedArtist = await get('SELECT * FROM Artists WHERE id = ?', [id]);
    res.status(200).json(updatedArtist);
  } catch (error) {
    console.error('updateArtist Error:', error);
    res.status(500).json({ error: 'Failed to update artist.' });
  }
};

export const deleteArtist = async (req, res) => {
  const { id } = req.params;

  try {
    const artist = await get('SELECT * FROM Artists WHERE id = ?', [id]);
    if (!artist) {
      return res.status(404).json({ error: 'Artist not found.' });
    }

    if (artist.image && artist.image !== '/uploads/images/default_artist.png') {
      deleteFile(artist.image);
    }

    // Delete artist (cascade deletes are not fully supported automatically by default in sqlite without PRAGMA foreign_keys=ON)
    // We will do clean deletes or rely on DB defaults
    await run('DELETE FROM Artists WHERE id = ?', [id]);
    // Set song artist refs to NULL (handled by ON DELETE SET NULL on DB if enabled)
    await run('UPDATE Songs SET artistId = NULL WHERE artistId = ?', [id]);
    await run('UPDATE Albums SET artistId = NULL WHERE artistId = ?', [id]);

    res.status(200).json({ success: true, message: 'Artist deleted successfully.' });
  } catch (error) {
    console.error('deleteArtist Error:', error);
    res.status(500).json({ error: 'Failed to delete artist.' });
  }
};
