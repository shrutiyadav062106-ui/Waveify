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

export const getGenres = async (req, res) => {
  try {
    const genres = await query('SELECT * FROM Genres ORDER BY name ASC');
    res.status(200).json(genres);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve genres.' });
  }
};

export const getGenreById = async (req, res) => {
  const { id } = req.params;
  const currentUserId = req.user ? req.user.id : null;

  try {
    const genre = await get('SELECT * FROM Genres WHERE id = ?', [id]);
    if (!genre) {
      return res.status(404).json({ error: 'Genre not found.' });
    }

    // 1. Fetch songs of this genre
    const songs = await query(
      `SELECT s.*, a.name as artistName, al.title as albumTitle 
       FROM Songs s 
       LEFT JOIN Artists a ON s.artistId = a.id 
       LEFT JOIN Albums al ON s.albumId = al.id 
       WHERE s.genreId = ? AND s.isPublished = 1 
       ORDER BY s.playCount DESC`,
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

    // 2. Fetch artists with songs in this genre
    const artists = await query(
      `SELECT DISTINCT a.* 
       FROM Artists a 
       INNER JOIN Songs s ON s.artistId = a.id 
       WHERE s.genreId = ? AND s.isPublished = 1 
       ORDER BY a.name ASC`,
      [id]
    );

    // 3. Fetch albums with songs in this genre
    const albums = await query(
      `SELECT DISTINCT al.*, a.name as artistName 
       FROM Albums al 
       INNER JOIN Songs s ON s.albumId = al.id 
       LEFT JOIN Artists a ON al.artistId = a.id
       WHERE s.genreId = ? AND s.isPublished = 1 
       ORDER BY al.title ASC`,
      [id]
    );

    // 4. Fetch playlists containing songs of this genre
    const playlists = await query(
      `SELECT DISTINCT p.* 
       FROM Playlists p 
       INNER JOIN PlaylistSongs ps ON ps.playlistId = p.id 
       INNER JOIN Songs s ON ps.songId = s.id 
       WHERE s.genreId = ? AND s.isPublished = 1 AND p.visibility = 'public' 
       ORDER BY p.title ASC`,
      [id]
    );

    res.status(200).json({
      genre,
      songs,
      artists,
      albums,
      playlists
    });
  } catch (error) {
    console.error('getGenreById Error:', error);
    res.status(500).json({ error: 'Failed to retrieve genre details.' });
  }
};

// ================= ADMIN CONTROLLERS =================

export const createGenre = async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Genre name is required.' });
  }

  const imageFile = req.file;
  const image = imageFile 
    ? `/uploads/images/${imageFile.filename}` 
    : '/uploads/images/default_genre.png';
  const genreId = `genre_${Date.now()}`;

  try {
    await run(
      'INSERT INTO Genres (id, name, image) VALUES (?, ?, ?)',
      [genreId, name, image]
    );

    const createdGenre = await get('SELECT * FROM Genres WHERE id = ?', [genreId]);
    res.status(201).json(createdGenre);
  } catch (error) {
    console.error('createGenre Error:', error);
    if (imageFile) deleteFile(image);
    res.status(500).json({ error: 'Failed to create genre.' });
  }
};

export const updateGenre = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  try {
    const existingGenre = await get('SELECT * FROM Genres WHERE id = ?', [id]);
    if (!existingGenre) {
      return res.status(404).json({ error: 'Genre not found.' });
    }

    let image = existingGenre.image;
    const imageFile = req.file;

    if (imageFile) {
      if (existingGenre.image && existingGenre.image !== '/uploads/images/default_genre.png') {
        deleteFile(existingGenre.image);
      }
      image = `/uploads/images/${imageFile.filename}`;
    }

    await run(
      'UPDATE Genres SET name = ?, image = ? WHERE id = ?',
      [name || existingGenre.name, image, id]
    );

    const updatedGenre = await get('SELECT * FROM Genres WHERE id = ?', [id]);
    res.status(200).json(updatedGenre);
  } catch (error) {
    console.error('updateGenre Error:', error);
    res.status(500).json({ error: 'Failed to update genre.' });
  }
};

export const deleteGenre = async (req, res) => {
  const { id } = req.params;

  try {
    const genre = await get('SELECT * FROM Genres WHERE id = ?', [id]);
    if (!genre) {
      return res.status(404).json({ error: 'Genre not found.' });
    }

    if (genre.image && genre.image !== '/uploads/images/default_genre.png') {
      deleteFile(genre.image);
    }

    await run('DELETE FROM Genres WHERE id = ?', [id]);
    // Set song genreId refs to NULL (handled by ON DELETE SET NULL on DB if enabled)
    await run('UPDATE Songs SET genreId = NULL WHERE genreId = ?', [id]);

    res.status(200).json({ success: true, message: 'Genre deleted successfully.' });
  } catch (error) {
    console.error('deleteGenre Error:', error);
    res.status(500).json({ error: 'Failed to delete genre.' });
  }
};
