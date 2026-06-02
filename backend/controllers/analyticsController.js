import { get, query } from '../config/db.js';

export const getDashboardStats = async (req, res) => {
  try {
    // 1. Total counts
    const totalSongsObj = await get('SELECT COUNT(*) as count FROM Songs');
    const totalArtistsObj = await get('SELECT COUNT(*) as count FROM Artists');
    const totalAlbumsObj = await get('SELECT COUNT(*) as count FROM Albums');
    const totalPlaylistsObj = await get('SELECT COUNT(*) as count FROM Playlists');
    const totalUsersObj = await get('SELECT COUNT(*) as count FROM Users');
    const totalStreamsObj = await get('SELECT COUNT(*) as count FROM ListeningHistory');

    // 2. Active users (streamed in the last 7 days)
    const activeUsersObj = await get(
      `SELECT COUNT(DISTINCT userId) as count 
       FROM ListeningHistory 
       WHERE datetime(streamedAt) >= datetime('now', '-7 days')`
    );

    // 3. Most played songs
    const topSongs = await query(
      `SELECT s.id, s.title, s.playCount, s.likesCount, s.coverImage,
              a.name as artistName, al.title as albumTitle
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       LEFT JOIN Albums al ON s.albumId = al.id
       ORDER BY s.playCount DESC
       LIMIT 5`
    );

    // 4. Most liked songs
    const topLikedSongs = await query(
      `SELECT s.id, s.title, s.likesCount, s.playCount, s.coverImage,
              a.name as artistName
       FROM Songs s
       LEFT JOIN Artists a ON s.artistId = a.id
       ORDER BY s.likesCount DESC
       LIMIT 5`
    );

    // 5. Most followed artists
    const topArtists = await query(
      `SELECT id, name, followersCount, image, isVerified
       FROM Artists
       ORDER BY followersCount DESC
       LIMIT 5`
    );

    // 6. Streams chart data (streams per day for the last 7 days)
    // In SQLite, date(streamedAt) extracts the YYYY-MM-DD
    const streamsHistory = await query(
      `SELECT date(streamedAt) as date, COUNT(*) as count
       FROM ListeningHistory
       WHERE datetime(streamedAt) >= datetime('now', '-7 days')
       GROUP BY date(streamedAt)
       ORDER BY date ASC`
    );

    res.status(200).json({
      counts: {
        songs: totalSongsObj.count,
        artists: totalArtistsObj.count,
        albums: totalAlbumsObj.count,
        playlists: totalPlaylistsObj.count,
        users: totalUsersObj.count,
        streams: totalStreamsObj.count,
        activeUsers: activeUsersObj.count
      },
      topSongs,
      topLikedSongs,
      topArtists,
      streamsHistory
    });
  } catch (error) {
    console.error('getDashboardStats Error:', error);
    res.status(500).json({ error: 'Failed to retrieve analytics dashboard statistics.' });
  }
};
