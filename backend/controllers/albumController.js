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

export const getAlbums = async (req, res) => {
  const { artistId } = req.query;
  try {
    let sql = `
      SELECT al.*, a.name as artistName 
      FROM Albums al 
      LEFT JOIN Artists a ON al.artistId = a.id
    `;
    const params = [];

    if (artistId) {
      sql += ' WHERE al.artistId = ?';
      params.push(artistId);
    }

    sql += ' ORDER BY al.releaseDate DESC';

    const albums = await query(sql, params);
    res.status(200).json(albums);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve albums.' });
  }
};

export const getAlbumById = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const album = await get(
      `SELECT al.*, a.name as artistName 
       FROM Albums al 
       LEFT JOIN Artists a ON al.artistId = a.id 
       WHERE al.id = ?`,
      [id]
    );

    if (!album) {
      return res.status(404).json({ error: 'Album not found.' });
    }

    // Get songs in this album
    const songs = await query(
      `SELECT s.*, a.name as artistName, g.name as genreName 
       FROM Songs s 
       LEFT JOIN Artists a ON s.artistId = a.id 
       LEFT JOIN Genres g ON s.genreId = g.id 
       WHERE s.albumId = ? AND s.isPublished = 1 
       ORDER BY s.createdAt ASC`,
      [id]
    );

    // Apply like status if user is logged in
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
      album,
      songs
    });
  } catch (error) {
    console.error('getAlbumById Error:', error);
    res.status(500).json({ error: 'Failed to retrieve album details.' });
  }
};

// ================= ADMIN CONTROLLERS =================

export const createAlbum = async (req, res) => {
  const { title, releaseDate, artistId } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Album title is required.' });
  }

  const coverImageFile = req.file;
  const coverImage = coverImageFile 
    ? `/uploads/images/${coverImageFile.filename}` 
    : '/uploads/images/default_cover.png';
  const albumId = `album_${Date.now()}`;

  try {
    await run(
      'INSERT INTO Albums (id, title, coverImage, releaseDate, artistId) VALUES (?, ?, ?, ?, ?)',
      [albumId, title, coverImage, releaseDate || '', artistId || null]
    );

    const createdAlbum = await get('SELECT * FROM Albums WHERE id = ?', [albumId]);
    res.status(201).json(createdAlbum);
  } catch (error) {
    console.error('createAlbum Error:', error);
    if (coverImageFile) deleteFile(coverImage);
    res.status(500).json({ error: 'Failed to create album.' });
  }
};

export const updateAlbum = async (req, res) => {
  const { id } = req.params;
  const { title, releaseDate, artistId } = req.body;

  try {
    const existingAlbum = await get('SELECT * FROM Albums WHERE id = ?', [id]);
    if (!existingAlbum) {
      return res.status(404).json({ error: 'Album not found.' });
    }

    let coverImage = existingAlbum.coverImage;
    const coverImageFile = req.file;

    if (coverImageFile) {
      if (existingAlbum.coverImage && existingAlbum.coverImage !== '/uploads/images/default_cover.png') {
        deleteFile(existingAlbum.coverImage);
      }
      coverImage = `/uploads/images/${coverImageFile.filename}`;
    }

    await run(
      'UPDATE Albums SET title = ?, coverImage = ?, releaseDate = ?, artistId = ? WHERE id = ?',
      [
        title || existingAlbum.title,
        coverImage,
        releaseDate !== undefined ? releaseDate : existingAlbum.releaseDate,
        artistId !== undefined ? (artistId === '' ? null : artistId) : existingAlbum.artistId,
        id
      ]
    );

    const updatedAlbum = await get('SELECT * FROM Albums WHERE id = ?', [id]);
    res.status(200).json(updatedAlbum);
  } catch (error) {
    console.error('updateAlbum Error:', error);
    res.status(500).json({ error: 'Failed to update album.' });
  }
};

export const deleteAlbum = async (req, res) => {
  const { id } = req.params;

  try {
    const album = await get('SELECT * FROM Albums WHERE id = ?', [id]);
    if (!album) {
      return res.status(404).json({ error: 'Album not found.' });
    }

    if (album.coverImage && album.coverImage !== '/uploads/images/default_cover.png') {
      deleteFile(album.coverImage);
    }

    await run('DELETE FROM Albums WHERE id = ?', [id]);
    // Set song albumId refs to NULL (handled by ON DELETE SET NULL on DB if enabled)
    await run('UPDATE Songs SET albumId = NULL WHERE albumId = ?', [id]);

    res.status(200).json({ success: true, message: 'Album deleted successfully.' });
  } catch (error) {
    console.error('deleteAlbum Error:', error);
    res.status(500).json({ error: 'Failed to delete album.' });
  }
};
