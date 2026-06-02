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

export const getPlaylists = async (req, res) => {
  const currentUserId = req.user ? req.user.id : null;
  const isAdmin = req.user && req.user.role === 'admin';
  const { featured } = req.query;

  try {
    let sql = `
      SELECT p.*, u.name as ownerName 
      FROM Playlists p 
      LEFT JOIN Users u ON p.ownerId = u.id
      WHERE 1=1
    `;
    const params = [];

    if (featured === 'true' || featured === '1') {
      sql += ' AND p.isFeatured = 1 AND p.visibility = "public"';
    } else if (isAdmin) {
      // Admins can view all playlists
    } else if (currentUserId) {
      // Return public playlists OR private playlists belonging to the user
      sql += ' AND (p.visibility = "public" OR p.ownerId = ?)';
      params.push(currentUserId);
    } else {
      sql += ' AND p.visibility = "public"';
    }

    sql += ' ORDER BY p.createdAt DESC';

    const playlists = await query(sql, params);
    res.status(200).json(playlists);
  } catch (error) {
    console.error('getPlaylists Error:', error);
    res.status(500).json({ error: 'Failed to retrieve playlists.' });
  }
};

export const getPlaylistById = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const playlist = await get(
      `SELECT p.*, u.name as ownerName 
       FROM Playlists p 
       LEFT JOIN Users u ON p.ownerId = u.id 
       WHERE p.id = ?`,
      [id]
    );

    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify visibility: if private, only owner can view (unless admin)
    const isAdmin = req.user && req.user.role === 'admin';
    if (playlist.visibility === 'private' && playlist.ownerId !== currentUserId && !isAdmin) {
      return res.status(403).json({ error: 'This playlist is private and cannot be accessed.' });
    }

    // Get songs in playlist
    const songs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle, g.name as genreName, ps.addedAt
       FROM Songs s 
       INNER JOIN PlaylistSongs ps ON s.id = ps.songId 
       LEFT JOIN Artists a ON s.artistId = a.id 
       LEFT JOIN Albums al ON s.albumId = al.id 
       LEFT JOIN Genres g ON s.genreId = g.id 
       WHERE ps.playlistId = ? AND s.isPublished = 1 
       ORDER BY ps.addedAt ASC`,
      [id]
    );

    // Apply like status if logged in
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
      playlist,
      songs
    });
  } catch (error) {
    console.error('getPlaylistById Error:', error);
    res.status(500).json({ error: 'Failed to retrieve playlist details.' });
  }
};

export const createPlaylist = async (req, res) => {
  const { title, description, visibility, isFeatured } = req.body;
  const ownerId = req.user.id;

  if (!title) {
    return res.status(400).json({ error: 'Playlist title is required.' });
  }

  const coverImageFile = req.file;
  const coverImage = coverImageFile 
    ? `/uploads/images/${coverImageFile.filename}` 
    : '/uploads/images/default_playlist.png';
  const playlistId = `playlist_${Date.now()}`;
  const visibilityVal = visibility || 'public';
  
  // Only admins can set featured
  const isAdmin = req.user.role === 'admin';
  const isFeatVal = isAdmin && (isFeatured === 'true' || isFeatured === '1' || isFeatured === 1) ? 1 : 0;

  try {
    await run(
      'INSERT INTO Playlists (id, title, description, coverImage, ownerId, visibility, isFeatured) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [playlistId, title, description || '', coverImage, ownerId, visibilityVal, isFeatVal]
    );

    const createdPlaylist = await get('SELECT * FROM Playlists WHERE id = ?', [playlistId]);
    res.status(201).json(createdPlaylist);
  } catch (error) {
    console.error('createPlaylist Error:', error);
    if (coverImageFile) deleteFile(coverImage);
    res.status(500).json({ error: 'Failed to create playlist.' });
  }
};

export const updatePlaylist = async (req, res) => {
  const { id } = req.params;
  const { title, description, visibility, isFeatured } = req.body;
  const currentUserId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  try {
    const existingPlaylist = await get('SELECT * FROM Playlists WHERE id = ?', [id]);
    if (!existingPlaylist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify ownership or admin
    if (existingPlaylist.ownerId !== currentUserId && !isAdmin) {
      return res.status(403).json({ error: 'You do not have permission to update this playlist.' });
    }

    let coverImage = existingPlaylist.coverImage;
    const coverImageFile = req.file;

    if (coverImageFile) {
      if (existingPlaylist.coverImage && existingPlaylist.coverImage !== '/uploads/images/default_playlist.png') {
        deleteFile(existingPlaylist.coverImage);
      }
      coverImage = `/uploads/images/${coverImageFile.filename}`;
    }

    const isFeatVal = isAdmin && isFeatured !== undefined
      ? (isFeatured === 'true' || isFeatured === '1' || isFeatured === 1 || isFeatured === true ? 1 : 0)
      : existingPlaylist.isFeatured;

    await run(
      'UPDATE Playlists SET title = ?, description = ?, coverImage = ?, visibility = ?, isFeatured = ? WHERE id = ?',
      [
        title || existingPlaylist.title,
        description !== undefined ? description : existingPlaylist.description,
        coverImage,
        visibility || existingPlaylist.visibility,
        isFeatVal,
        id
      ]
    );

    const updatedPlaylist = await get('SELECT * FROM Playlists WHERE id = ?', [id]);
    res.status(200).json(updatedPlaylist);
  } catch (error) {
    console.error('updatePlaylist Error:', error);
    res.status(500).json({ error: 'Failed to update playlist.' });
  }
};

export const deletePlaylist = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  try {
    const playlist = await get('SELECT * FROM Playlists WHERE id = ?', [id]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify ownership or admin
    if (playlist.ownerId !== currentUserId && !isAdmin) {
      return res.status(403).json({ error: 'You do not have permission to delete this playlist.' });
    }

    if (playlist.coverImage && playlist.coverImage !== '/uploads/images/default_playlist.png') {
      deleteFile(playlist.coverImage);
    }

    await run('DELETE FROM Playlists WHERE id = ?', [id]);
    // PlaylistSongs will cascade delete automatically since it references Playlists(id) with ON DELETE CASCADE

    res.status(200).json({ success: true, message: 'Playlist deleted successfully.' });
  } catch (error) {
    console.error('deletePlaylist Error:', error);
    res.status(500).json({ error: 'Failed to delete playlist.' });
  }
};

export const addSongToPlaylist = async (req, res) => {
  const { playlistId } = req.params;
  const { songId } = req.body;
  const currentUserId = req.user.id;

  if (!songId) {
    return res.status(400).json({ error: 'songId is required.' });
  }

  try {
    const playlist = await get('SELECT * FROM Playlists WHERE id = ?', [playlistId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify ownership or admin
    const isAdmin = req.user.role === 'admin';
    if (playlist.ownerId !== currentUserId && !isAdmin) {
      return res.status(403).json({ error: 'You do not have permission to modify this playlist.' });
    }

    // Check if song exists
    const song = await get('SELECT 1 FROM Songs WHERE id = ?', [songId]);
    if (!song) {
      return res.status(404).json({ error: 'Song not found.' });
    }

    // Check if already in playlist
    const exists = await get('SELECT 1 FROM PlaylistSongs WHERE playlistId = ? AND songId = ?', [playlistId, songId]);
    if (exists) {
      return res.status(400).json({ error: 'Song is already in this playlist.' });
    }

    await run('INSERT INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', [playlistId, songId]);

    // Send notifications to owner if modified by admin or update log
    res.status(200).json({ success: true, message: 'Song added to playlist.' });
  } catch (error) {
    console.error('addSongToPlaylist Error:', error);
    res.status(500).json({ error: 'Failed to add song to playlist.' });
  }
};

export const removeSongFromPlaylist = async (req, res) => {
  const { playlistId, songId } = req.params;
  const currentUserId = req.user.id;

  try {
    const playlist = await get('SELECT * FROM Playlists WHERE id = ?', [playlistId]);
    if (!playlist) {
      return res.status(404).json({ error: 'Playlist not found.' });
    }

    // Verify ownership or admin
    const isAdmin = req.user.role === 'admin';
    if (playlist.ownerId !== currentUserId && !isAdmin) {
      return res.status(403).json({ error: 'You do not have permission to modify this playlist.' });
    }

    await run('DELETE FROM PlaylistSongs WHERE playlistId = ? AND songId = ?', [playlistId, songId]);

    res.status(200).json({ success: true, message: 'Song removed from playlist.' });
  } catch (error) {
    console.error('removeSongFromPlaylist Error:', error);
    res.status(500).json({ error: 'Failed to remove song from playlist.' });
  }
};
