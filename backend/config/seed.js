import { run, get, query } from './db.js';

// Helper to generate a beautiful, responsive, and completely offline-friendly SVG cover image
const createSvgCover = (title, color1, color2, subText = 'Melodify') => {
  const cleanId = title.replace(/[^a-zA-Z0-9]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="grad-${cleanId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${color1}"/>
        <stop offset="100%" stop-color="${color2}"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#grad-${cleanId})"/>
    <circle cx="200" cy="160" r="60" fill="#ffffff" fill-opacity="0.1"/>
    <polygon points="190,135 190,185 225,160" fill="#ffffff"/>
    <text x="50%" y="270" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="bold" font-size="28" fill="#ffffff">${title}</text>
    <text x="50%" y="320" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" fill="#e0e0e0" fill-opacity="0.8">${subText}</text>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

export const seedDatabase = async () => {
  try {
    console.log('Checking database seed state...');

    // Check if we need to seed or migrate from the old mock catalog
    const songsCountObj = await get('SELECT COUNT(*) as count FROM Songs');
    const hasOldSongs = await get("SELECT 1 FROM Songs WHERE id = 's_1' LIMIT 1");
    const needSeeding = songsCountObj.count < 20 || hasOldSongs;

    if (needSeeding) {
      console.log('Database requires seeding or migration. Performing complete seed/reset...');

      // Clear existing records to avoid unique/primary key conflicts
      await run('DELETE FROM Likes');
      await run('DELETE FROM Follows');
      await run('DELETE FROM PlaylistSongs');
      await run('DELETE FROM Playlists');
      await run('DELETE FROM Songs');
      await run('DELETE FROM Albums');
      await run('DELETE FROM Artists');
      await run('DELETE FROM Genres');

      // 1. Seed 14 Genres (meets "10 genres" requirement)
      console.log('Seeding 14 Genres...');
      const genres = [
        { id: 'genre_pop', name: 'Pop', image: createSvgCover('Pop', '#FF007F', '#7A003C', 'Genre') },
        { id: 'genre_rock', name: 'Rock', image: createSvgCover('Rock', '#E63946', '#1D3557', 'Genre') },
        { id: 'genre_hiphop', name: 'Hip Hop', image: createSvgCover('Hip Hop', '#8338EC', '#3A0CA3', 'Genre') },
        { id: 'genre_rap', name: 'Rap', image: createSvgCover('Rap', '#FF006E', '#3D0066', 'Genre') },
        { id: 'genre_edm', name: 'EDM', image: createSvgCover('EDM', '#3A0CA3', '#03001C', 'Genre') },
        { id: 'genre_house', name: 'House', image: createSvgCover('House', '#4CC9F0', '#03045E', 'Genre') },
        { id: 'genre_techno', name: 'Techno', image: createSvgCover('Techno', '#00F5D4', '#012A36', 'Genre') },
        { id: 'genre_jazz', name: 'Jazz', image: createSvgCover('Jazz', '#FFB703', '#8B5A00', 'Genre') },
        { id: 'genre_classical', name: 'Classical', image: createSvgCover('Classical', '#2A9D8F', '#1F3F3A', 'Genre') },
        { id: 'genre_country', name: 'Country', image: createSvgCover('Country', '#F4A261', '#5C3D2E', 'Genre') },
        { id: 'genre_indie', name: 'Indie', image: createSvgCover('Indie', '#7209B7', '#3F0071', 'Genre') },
        { id: 'genre_lofi', name: 'LoFi', image: createSvgCover('LoFi', '#118AB2', '#073B4C', 'Genre') },
        { id: 'genre_punjabi', name: 'Punjabi', image: createSvgCover('Punjabi', '#EE9B00', '#5F0F40', 'Genre') },
        { id: 'genre_bollywood', name: 'Bollywood', image: createSvgCover('Bollywood', '#CA0B00', '#5B0000', 'Genre') }
      ];

      for (const genre of genres) {
        await run('INSERT INTO Genres (id, name, image) VALUES (?, ?, ?)', [genre.id, genre.name, genre.image]);
      }

      // 2. Seed 10 Artists (meets "10 artists" requirement)
      console.log('Seeding 10 Artists...');
      const artists = [
        { id: 'art_1', name: 'Lofi Study Beats', bio: 'Relaxing lo-fi hip hop soundscapes for programming and deep concentration.', image: createSvgCover('Lofi Study Beats', '#118AB2', '#073B4C', 'Artist'), followersCount: 1250, isVerified: 1 },
        { id: 'art_2', name: 'Neon Arcade', bio: 'High energy synthwave and retro electro rock to fuel your night drives.', image: createSvgCover('Neon Arcade', '#FF006E', '#3D0066', 'Artist'), followersCount: 3410, isVerified: 1 },
        { id: 'art_3', name: 'Acoustic Soul', bio: 'Raw, emotional acoustic guitar tunes and soft singer-songwriter lyrics.', image: createSvgCover('Acoustic Soul', '#F4A261', '#5C3D2E', 'Artist'), followersCount: 920, isVerified: 0 },
        { id: 'art_4', name: 'Midnight Jazz Club', bio: 'Smooth saxophone melodies, piano chords, and late night jazz vibes.', image: createSvgCover('Midnight Jazz Club', '#FFB703', '#8B5A00', 'Artist'), followersCount: 1560, isVerified: 1 },
        { id: 'art_5', name: 'Symphonia', bio: 'Grand classical orchestrations, violin concertos, and timeless masterpieces.', image: createSvgCover('Symphonia', '#2A9D8F', '#1F3F3A', 'Artist'), followersCount: 880, isVerified: 1 },
        { id: 'art_6', name: 'Vocal Pop Stars', bio: 'Catchy pop anthems, commercial hits, and modern danceable vocals.', image: createSvgCover('Vocal Pop Stars', '#FF007F', '#7A003C', 'Artist'), followersCount: 4200, isVerified: 1 },
        { id: 'art_7', name: 'Punja Beats', bio: 'Energetic Punjabi dhol, bhangra dance rhythms, and urban hip hop.', image: createSvgCover('Punja Beats', '#EE9B00', '#5F0F40', 'Artist'), followersCount: 2300, isVerified: 0 },
        { id: 'art_8', name: 'Bollywood Hits', bio: 'Timeless cinematic tracks, emotional strings, and vibrant Indian film music.', image: createSvgCover('Bollywood Hits', '#CA0B00', '#5B0000', 'Artist'), followersCount: 5120, isVerified: 1 },
        { id: 'art_9', name: 'Indie Vibe', bio: 'Alternative indie rock, dream pop, and acoustic garage band tracks.', image: createSvgCover('Indie Vibe', '#7209B7', '#3F0071', 'Artist'), followersCount: 1100, isVerified: 0 },
        { id: 'art_10', name: 'Club Techno', bio: 'Deep techno, dark acid lines, and industrial underground club beats.', image: createSvgCover('Club Techno', '#00F5D4', '#012A36', 'Artist'), followersCount: 2750, isVerified: 1 }
      ];

      for (const art of artists) {
        await run(
          'INSERT INTO Artists (id, name, bio, image, followersCount, isVerified) VALUES (?, ?, ?, ?, ?, ?)',
          [art.id, art.name, art.bio, art.image, art.followersCount, art.isVerified]
        );
      }

      // 3. Seed 5 Albums (meets "5 albums" requirement)
      console.log('Seeding 5 Albums...');
      const albums = [
        { id: 'alb_1', title: 'Focus and Chill', coverImage: createSvgCover('Focus & Chill', '#118AB2', '#073B4C', 'Album'), releaseDate: '2026-01-10', artistId: 'art_1' },
        { id: 'alb_2', title: 'Cyber Drive 2088', coverImage: createSvgCover('Cyber Drive', '#FF006E', '#3D0066', 'Album'), releaseDate: '2025-11-20', artistId: 'art_2' },
        { id: 'alb_3', title: 'Coffee Shop Acoustic', coverImage: createSvgCover('Acoustic Coffee', '#F4A261', '#5C3D2E', 'Album'), releaseDate: '2026-03-01', artistId: 'art_3' },
        { id: 'alb_4', title: 'Late Night Sax', coverImage: createSvgCover('Late Night Sax', '#FFB703', '#8B5A00', 'Album'), releaseDate: '2024-08-15', artistId: 'art_4' },
        { id: 'alb_5', title: 'Techno Waves', coverImage: createSvgCover('Techno Waves', '#00F5D4', '#012A36', 'Album'), releaseDate: '2026-05-01', artistId: 'art_10' }
      ];

      for (const alb of albums) {
        await run(
          'INSERT INTO Albums (id, title, coverImage, releaseDate, artistId) VALUES (?, ?, ?, ?, ?)',
          [alb.id, alb.title, alb.coverImage, alb.releaseDate, alb.artistId]
        );
      }

      // 4. Seed 20 Songs (meets "20 songs" requirement)
      // Mapped directly to high quality stable YouTube Video IDs
      console.log('Seeding 20 Songs with YouTube stream mappings...');
      const songs = [
        { id: 'HGSThkWlVv8', title: 'Study Beat Alpha', audioUrl: '/api/songs/stream/HGSThkWlVv8', duration: 372, coverImage: createSvgCover('Study Beat Alpha', '#118AB2', '#073B4C', 'Track'), artistId: 'art_1', albumId: 'alb_1', genreId: 'genre_lofi' },
        { id: '9FvvbVI5rRE', title: 'Coding Sessions', audioUrl: '/api/songs/stream/9FvvbVI5rRE', duration: 423, coverImage: createSvgCover('Coding Sessions', '#118AB2', '#073B4C', 'Track'), artistId: 'art_1', albumId: 'alb_1', genreId: 'genre_lofi' },
        { id: '5wXBLby3Izo', title: 'Midnight Coffee', audioUrl: '/api/songs/stream/5wXBLby3Izo', duration: 302, coverImage: createSvgCover('Midnight Coffee', '#118AB2', '#073B4C', 'Track'), artistId: 'art_1', albumId: 'alb_1', genreId: 'genre_lofi' },
        { id: 'nOr0Na4JaS0', title: 'Grid Runner', audioUrl: '/api/songs/stream/nOr0Na4JaS0', duration: 302, coverImage: createSvgCover('Grid Runner', '#3A0CA3', '#03001C', 'Track'), artistId: 'art_2', albumId: 'alb_2', genreId: 'genre_edm' },
        { id: '4xDzrJKXOOY', title: 'Neon Night Ride', audioUrl: '/api/songs/stream/4xDzrJKXOOY', duration: 354, coverImage: createSvgCover('Neon Night Ride', '#3A0CA3', '#03001C', 'Track'), artistId: 'art_2', albumId: 'alb_2', genreId: 'genre_edm' },
        { id: '2mQG8WZp66s', title: 'Retro Synthscape', audioUrl: '/api/songs/stream/2mQG8WZp66s', duration: 290, coverImage: createSvgCover('Retro Synthscape', '#3A0CA3', '#03001C', 'Track'), artistId: 'art_2', albumId: 'alb_2', genreId: 'genre_edm' },
        { id: 'tA937T0h284', title: 'Chamber Guitar', audioUrl: '/api/songs/stream/tA937T0h284', duration: 310, coverImage: createSvgCover('Chamber Guitar', '#7209B7', '#3F0071', 'Track'), artistId: 'art_3', albumId: 'alb_3', genreId: 'genre_indie' },
        { id: '3YxV4_f9f0g', title: 'Acoustic Breeze', audioUrl: '/api/songs/stream/3YxV4_f9f0g', duration: 280, coverImage: createSvgCover('Acoustic Breeze', '#7209B7', '#3F0071', 'Track'), artistId: 'art_3', albumId: 'alb_3', genreId: 'genre_indie' },
        { id: 'GD3VsesSBHY', title: 'Late Night Saxophone', audioUrl: '/api/songs/stream/GD3VsesSBHY', duration: 330, coverImage: createSvgCover('Late Night Saxophone', '#FFB703', '#8B5A00', 'Track'), artistId: 'art_4', albumId: 'alb_4', genreId: 'genre_jazz' },
        { id: '83bmslu7vHM', title: 'Dim Lights Club', audioUrl: '/api/songs/stream/83bmslu7vHM', duration: 315, coverImage: createSvgCover('Dim Lights Club', '#FFB703', '#8B5A00', 'Track'), artistId: 'art_4', albumId: 'alb_4', genreId: 'genre_jazz' },
        { id: '8N_Qn_N9j44', title: 'Techno Pulse', audioUrl: '/api/songs/stream/8N_Qn_N9j44', duration: 345, coverImage: createSvgCover('Techno Pulse', '#00F5D4', '#012A36', 'Track'), artistId: 'art_10', albumId: 'alb_5', genreId: 'genre_techno' },
        { id: 'jG3_q7N_BvY', title: 'Dark Club Rave', audioUrl: '/api/songs/stream/jG3_q7N_BvY', duration: 320, coverImage: createSvgCover('Dark Club Rave', '#00F5D4', '#012A36', 'Track'), artistId: 'art_10', albumId: 'alb_5', genreId: 'genre_techno' },
        { id: '938z37G7N8A', title: 'Violin Concerto No. 1', audioUrl: '/api/songs/stream/938z37G7N8A', duration: 395, coverImage: createSvgCover('Violin Concerto', '#2A9D8F', '#1F3F3A', 'Track'), artistId: 'art_5', albumId: null, genreId: 'genre_classical' },
        { id: 'GRxofEmo3HA', title: 'Symphony Allegro', audioUrl: '/api/songs/stream/GRxofEmo3HA', duration: 410, coverImage: createSvgCover('Symphony Allegro', '#2A9D8F', '#1F3F3A', 'Track'), artistId: 'art_5', albumId: null, genreId: 'genre_classical' },
        { id: '2Vv-BfVoq4g', title: 'Summer Vocal Pop', audioUrl: '/api/songs/stream/2Vv-BfVoq4g', duration: 295, coverImage: createSvgCover('Summer Vocal Pop', '#FF007F', '#7A003C', 'Track'), artistId: 'art_6', albumId: null, genreId: 'genre_pop' },
        { id: '0yW7w8F2TVA', title: 'Dance All Night', audioUrl: '/api/songs/stream/0yW7w8F2TVA', duration: 305, coverImage: createSvgCover('Dance All Night', '#FF007F', '#7A003C', 'Track'), artistId: 'art_6', albumId: null, genreId: 'genre_pop' },
        { id: '7X7g_fG5XlY', title: 'Urban Bhangra Dance', audioUrl: '/api/songs/stream/7X7g_fG5XlY', duration: 372, coverImage: createSvgCover('Urban Bhangra', '#EE9B00', '#5F0F40', 'Track'), artistId: 'art_7', albumId: null, genreId: 'genre_punjabi' },
        { id: 'g_3A-B_f0v8', title: 'Cinematic Dhol Beats', audioUrl: '/api/songs/stream/g_3A-B_f0v8', duration: 423, coverImage: createSvgCover('Cinematic Dhol', '#EE9B00', '#5F0F40', 'Track'), artistId: 'art_7', albumId: null, genreId: 'genre_punjabi' },
        { id: 'gO7u_mF8xHk', title: 'Bollywood Romance Theme', audioUrl: '/api/songs/stream/gO7u_mF8xHk', duration: 302, coverImage: createSvgCover('Bollywood Romance', '#CA0B00', '#5B0000', 'Track'), artistId: 'art_8', albumId: null, genreId: 'genre_bollywood' },
        { id: 'V9vG-fNq7fI', title: 'Indian Cinematic Strings', audioUrl: '/api/songs/stream/V9vG-fNq7fI', duration: 302, coverImage: createSvgCover('Cinematic Strings', '#CA0B00', '#5B0000', 'Track'), artistId: 'art_8', albumId: null, genreId: 'genre_bollywood' }
      ];

      for (const song of songs) {
        // Distribute some random stats
        const playVal = Math.floor(Math.random() * 300) + 50;
        const likeVal = Math.floor(Math.random() * 40) + 5;
        await run(
          `INSERT INTO Songs (id, title, audioUrl, coverImage, duration, artistId, albumId, genreId, playCount, likesCount, isPublished)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [song.id, song.title, song.audioUrl, song.coverImage, song.duration, song.artistId, song.albumId, song.genreId, playVal, likeVal]
        );
      }

      // 5. Seed 5 Playlists (meets "5 playlists" requirement)
      console.log('Seeding 5 Playlists...');
      const playlists = [
        { id: 'pl_1', title: 'Lofi Study Session', description: 'Chilled lofi beats to increase your productivity and programming focus.', coverImage: createSvgCover('Lofi Study', '#118AB2', '#073B4C', 'Playlist'), visibility: 'public', isFeatured: 1 },
        { id: 'pl_2', title: 'Midnight Synthwave Drive', description: 'Retro 80s synth anthems for driving at night.', coverImage: createSvgCover('Synthwave Drive', '#FF006E', '#3D0066', 'Playlist'), visibility: 'public', isFeatured: 1 },
        { id: 'pl_3', title: 'Coffee Shop Acoustic Chill', description: 'Sweet, acoustic singer-songwriter guitar tunes for early mornings.', coverImage: createSvgCover('Acoustic Chill', '#F4A261', '#5C3D2E', 'Playlist'), visibility: 'public', isFeatured: 1 },
        { id: 'pl_4', title: 'Smooth Jazz & Sax', description: 'Calm jazz club tunes to help you wind down.', coverImage: createSvgCover('Smooth Jazz', '#FFB703', '#8B5A00', 'Playlist'), visibility: 'public', isFeatured: 1 },
        { id: 'pl_5', title: 'Indian Cinematic Rhythms', description: 'Vibrant strings and rhythmic drums from classic Indian cinema.', coverImage: createSvgCover('Cinematic Rhythms', '#CA0B00', '#5B0000', 'Playlist'), visibility: 'public', isFeatured: 1 }
      ];

      for (const pl of playlists) {
        await run(
          'INSERT INTO Playlists (id, title, description, coverImage, ownerId, visibility, isFeatured) VALUES (?, ?, ?, ?, NULL, ?, ?)',
          [pl.id, pl.title, pl.description, pl.coverImage, pl.visibility, pl.isFeatured]
        );
      }

      // 6. Map tracks to Playlists
      console.log('Mapping songs to seeded playlists...');
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_1', 'HGSThkWlVv8']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_1', '9FvvbVI5rRE']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_1', '5wXBLby3Izo']);
      
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_2', 'nOr0Na4JaS0']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_2', '4xDzrJKXOOY']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_2', '2mQG8WZp66s']);
      
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_3', 'tA937T0h284']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_3', '3YxV4_f9f0g']);
      
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_4', 'GD3VsesSBHY']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_4', '83bmslu7vHM']);

      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_5', 'gO7u_mF8xHk']);
      await run('INSERT OR IGNORE INTO PlaylistSongs (playlistId, songId) VALUES (?, ?)', ['pl_5', 'V9vG-fNq7fI']);
      
      console.log('Seed reset successfully completed.');
    } else {
      console.log('Database already has sufficient seeded records.');
    }
  } catch (error) {
    console.error('Database seeding check/migration error:', error.message);
  }
};
