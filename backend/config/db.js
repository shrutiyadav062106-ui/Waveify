import sqlite3 from 'sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, '..', 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to SQLite database at', dbPath);
  }
});

// Helper functions that return promises
export const query = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const run = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

export const get = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Initialize database schema
export const initDB = async () => {
  const schema = `
    CREATE TABLE IF NOT EXISTS Users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      avatar TEXT,
      role TEXT DEFAULT 'user',
      status TEXT DEFAULT 'active',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS Artists (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      bio TEXT,
      image TEXT,
      followersCount INTEGER DEFAULT 0,
      isVerified INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS Albums (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      coverImage TEXT,
      releaseDate TEXT,
      artistId TEXT,
      FOREIGN KEY(artistId) REFERENCES Artists(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS Genres (
      id TEXT PRIMARY KEY,
      name TEXT UNIQUE NOT NULL,
      image TEXT
    );

    CREATE TABLE IF NOT EXISTS Songs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      audioUrl TEXT NOT NULL,
      coverImage TEXT,
      duration INTEGER DEFAULT 0,
      artistId TEXT,
      albumId TEXT,
      genreId TEXT,
      playCount INTEGER DEFAULT 0,
      likesCount INTEGER DEFAULT 0,
      isPublished INTEGER DEFAULT 1,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(artistId) REFERENCES Artists(id) ON DELETE SET NULL,
      FOREIGN KEY(albumId) REFERENCES Albums(id) ON DELETE SET NULL,
      FOREIGN KEY(genreId) REFERENCES Genres(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS Playlists (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      coverImage TEXT,
      ownerId TEXT,
      visibility TEXT DEFAULT 'public',
      isFeatured INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(ownerId) REFERENCES Users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS PlaylistSongs (
      playlistId TEXT,
      songId TEXT,
      addedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (playlistId, songId),
      FOREIGN KEY(playlistId) REFERENCES Playlists(id) ON DELETE CASCADE,
      FOREIGN KEY(songId) REFERENCES Songs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Likes (
      userId TEXT,
      songId TEXT,
      likedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (userId, songId),
      FOREIGN KEY(userId) REFERENCES Users(id) ON DELETE CASCADE,
      FOREIGN KEY(songId) REFERENCES Songs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Follows (
      userId TEXT,
      artistId TEXT,
      followedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (userId, artistId),
      FOREIGN KEY(userId) REFERENCES Users(id) ON DELETE CASCADE,
      FOREIGN KEY(artistId) REFERENCES Artists(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ListeningHistory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId TEXT,
      songId TEXT,
      streamedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES Users(id) ON DELETE SET NULL,
      FOREIGN KEY(songId) REFERENCES Songs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Notifications (
      id TEXT PRIMARY KEY,
      userId TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(userId) REFERENCES Users(id) ON DELETE CASCADE
    );
  `;

  // Split and execute statements one by one since sqlite3 db.run only runs first statement if not split
  const statements = schema.split(';').map(s => s.trim()).filter(s => s.length > 0);
  for (const statement of statements) {
    await new Promise((resolve, reject) => {
      db.run(statement, (err) => {
        if (err) {
          console.error('Error running migrations:', err.message);
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
  console.log('Database tables verified/initialized.');
};

export default db;
