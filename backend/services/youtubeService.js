import { Innertube } from 'youtubei.js';
import fs from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let yt = null;

// Mock database to serve when offline (matches the seeded catalog structure)
const mockDb = {
  songs: [
    { id: 's_1', title: 'Study Beat Alpha', artistName: 'Lofi Study Beats', artistId: 'art_1', duration: 372, coverImage: 'pop_art_gradient_lofi', genreId: 'genre_lofi' },
    { id: 's_2', title: 'Coding Sessions', artistName: 'Lofi Study Beats', artistId: 'art_1', duration: 423, coverImage: 'pop_art_gradient_lofi', genreId: 'genre_lofi' },
    { id: 's_3', title: 'Midnight Coffee', artistName: 'Lofi Study Beats', artistId: 'art_1', duration: 302, coverImage: 'pop_art_gradient_lofi', genreId: 'genre_lofi' },
    { id: 's_4', title: 'Grid Runner', artistName: 'Neon Arcade', artistId: 'art_2', duration: 302, coverImage: 'pop_art_gradient_edm', genreId: 'genre_edm' },
    { id: 's_5', title: 'Neon Night Ride', artistName: 'Neon Arcade', artistId: 'art_2', duration: 354, coverImage: 'pop_art_gradient_edm', genreId: 'genre_edm' },
    { id: 's_6', title: 'Retro Synthscape', artistName: 'Neon Arcade', artistId: 'art_2', duration: 290, coverImage: 'pop_art_gradient_edm', genreId: 'genre_edm' },
    { id: 's_7', title: 'Chamber Guitar', artistName: 'Acoustic Soul', artistId: 'art_3', duration: 310, coverImage: 'pop_art_gradient_indie', genreId: 'genre_indie' },
    { id: 's_8', title: 'Acoustic Breeze', artistName: 'Acoustic Soul', artistId: 'art_3', duration: 280, coverImage: 'pop_art_gradient_indie', genreId: 'genre_indie' },
    { id: 's_9', title: 'Late Night Saxophone', artistName: 'Midnight Jazz Club', artistId: 'art_4', duration: 330, coverImage: 'pop_art_gradient_jazz', genreId: 'genre_jazz' },
    { id: 's_10', title: 'Dim Lights Club', artistName: 'Midnight Jazz Club', artistId: 'art_4', duration: 315, coverImage: 'pop_art_gradient_jazz', genreId: 'genre_jazz' },
    { id: 's_11', title: 'Techno Pulse', artistName: 'Club Techno', artistId: 'art_10', duration: 345, coverImage: 'pop_art_gradient_techno', genreId: 'genre_techno' },
    { id: 's_12', title: 'Dark Club Rave', artistName: 'Club Techno', artistId: 'art_10', duration: 320, coverImage: 'pop_art_gradient_techno', genreId: 'genre_techno' },
    { id: 's_13', title: 'Violin Concerto No. 1', artistName: 'Symphonia', artistId: 'art_5', duration: 395, coverImage: 'pop_art_gradient_classical', genreId: 'genre_classical' },
    { id: 's_14', title: 'Symphony Allegro', artistName: 'Symphonia', artistId: 'art_5', duration: 410, coverImage: 'pop_art_gradient_classical', genreId: 'genre_classical' },
    { id: 's_15', title: 'Summer Vocal Pop', artistName: 'Vocal Pop Stars', artistId: 'art_6', duration: 295, coverImage: 'pop_art_gradient_pop', genreId: 'genre_pop' },
    { id: 's_16', title: 'Dance All Night', artistName: 'Vocal Pop Stars', artistId: 'art_6', duration: 305, coverImage: 'pop_art_gradient_pop', genreId: 'genre_pop' },
    { id: 's_17', title: 'Urban Bhangra Dance', artistName: 'Punja Beats', artistId: 'art_7', duration: 372, coverImage: 'pop_art_gradient_punjabi', genreId: 'genre_punjabi' },
    { id: 's_18', title: 'Cinematic Dhol Beats', artistName: 'Punja Beats', artistId: 'art_7', duration: 423, coverImage: 'pop_art_gradient_punjabi', genreId: 'genre_punjabi' },
    { id: 's_19', title: 'Bollywood Romance Theme', artistName: 'Bollywood Hits', artistId: 'art_8', duration: 302, coverImage: 'pop_art_gradient_bollywood', genreId: 'genre_bollywood' },
    { id: 's_20', title: 'Indian Cinematic Strings', artistName: 'Bollywood Hits', artistId: 'art_8', duration: 302, coverImage: 'pop_art_gradient_bollywood', genreId: 'genre_bollywood' }
  ],
  playlists: [
    { id: 'pl_1', title: 'Lofi Study Session', description: 'Chilled lofi beats to increase your productivity and programming focus.', coverImage: 'pop_art_gradient_lofi' },
    { id: 'pl_2', title: 'Midnight Synthwave Drive', description: 'Retro 80s synth anthems for driving at night.', coverImage: 'pop_art_gradient_synth' },
    { id: 'pl_3', title: 'Coffee Shop Acoustic Chill', description: 'Sweet, acoustic singer-songwriter guitar tunes for early mornings.', coverImage: 'pop_art_gradient_acoustic' },
    { id: 'pl_4', title: 'Smooth Jazz & Sax', description: 'Calm jazz club tunes to help you wind down.', coverImage: 'pop_art_gradient_jazz' },
    { id: 'pl_5', title: 'Indian Cinematic Rhythms', description: 'Vibrant strings and rhythmic drums from classic Indian cinema.', coverImage: 'pop_art_gradient_bollywood' }
  ],
  artists: [
    { id: 'art_1', name: 'Lofi Study Beats', followersCount: 1250, isVerified: 1, image: 'pop_art_gradient_lofi' },
    { id: 'art_2', name: 'Neon Arcade', followersCount: 3410, isVerified: 1, image: 'pop_art_gradient_synth' },
    { id: 'art_3', name: 'Acoustic Soul', followersCount: 920, isVerified: 0, image: 'pop_art_gradient_acoustic' },
    { id: 'art_4', name: 'Midnight Jazz Club', followersCount: 1560, isVerified: 1, image: 'pop_art_gradient_jazz' },
    { id: 'art_5', name: 'Symphonia', followersCount: 880, isVerified: 1, image: 'pop_art_gradient_classical' }
  ]
};

// Helper to generate dynamic SVG inline placeholder covers for offline mocks
const createSvgCover = (title, color1, color2, subText = 'YT Music') => {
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

const mapCover = (keyword, title) => {
  if (keyword.includes('lofi')) return createSvgCover(title, '#118AB2', '#073B4C');
  if (keyword.includes('synth') || keyword.includes('edm')) return createSvgCover(title, '#FF006E', '#3D0066');
  if (keyword.includes('indie') || keyword.includes('acoustic')) return createSvgCover(title, '#F4A261', '#5C3D2E');
  if (keyword.includes('jazz')) return createSvgCover(title, '#FFB703', '#8B5A00');
  if (keyword.includes('classical')) return createSvgCover(title, '#2A9D8F', '#1F3F3A');
  if (keyword.includes('punjabi') || keyword.includes('pop')) return createSvgCover(title, '#EE9B00', '#5F0F40');
  return createSvgCover(title, '#CA0B00', '#5B0000');
};

const getClient = async () => {
  if (!yt) {
    console.log('Initializing Innertube connection...');
    // Enable retrieve_player to fetch the YouTube player and support signature decryption
    yt = await Innertube.create({
      retrieve_player: true
    });
    console.log('Innertube initialized successfully!');
  }
  return yt;
};

export const searchSongs = async (queryStr) => {
  try {
    const client = await getClient();
    if (!client) {
      return [];
    }

    const results = await client.music.search(queryStr, { type: 'song' });
    if (!results.songs || !results.songs.contents || results.songs.contents.length === 0) {
      return [];
    }

    return results.songs.contents.map(song => ({
      id: song.id,
      title: song.title,
      artistName: song.artists?.[0]?.name || 'Unknown Artist',
      artistId: song.artists?.[0]?.channel_id || '',
      albumTitle: song.album?.name || '',
      albumId: song.album?.id || '',
      coverImage: song.id ? `https://i.ytimg.com/vi/${song.id}/mqdefault.jpg` : (song.thumbnails?.[0]?.url || song.thumbnail?.url || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48L3N2Zz4='),
      audioUrl: `/api/songs/stream/${song.id}`,
      duration: song.duration?.seconds || 180
    }));
  } catch (e) {
    console.error('InnerTube search failed:', e.message);
    return [];
  }
};

export const getTrendingSongs = async () => {
  try {
    const client = await getClient();
    if (!client) {
      return [];
    }

    const results = await client.music.search('trending popular hits', { type: 'song' });
    if (!results.songs || !results.songs.contents || results.songs.contents.length === 0) {
      return [];
    }

    return results.songs.contents.slice(0, 12).map(song => ({
      id: song.id,
      title: song.title,
      artistName: song.artists?.[0]?.name || 'Unknown Artist',
      artistId: song.artists?.[0]?.channel_id || '',
      albumTitle: song.album?.name || '',
      coverImage: song.id ? `https://i.ytimg.com/vi/${song.id}/mqdefault.jpg` : (song.thumbnails?.[0]?.url || song.thumbnail?.url || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48L3N2Zz4='),
      audioUrl: `/api/songs/stream/${song.id}`,
      duration: song.duration?.seconds || 180
    }));
  } catch (e) {
    console.warn('InnerTube trending fetch failed:', e.message);
    return [];
  }
};

export const getNewReleases = async () => {
  try {
    const client = await getClient();
    if (!client) {
      return [];
    }

    const results = await client.music.search('new release music 2026', { type: 'song' });
    if (!results.songs || !results.songs.contents || results.songs.contents.length === 0) {
      return [];
    }

    return results.songs.contents.slice(0, 12).map(song => ({
      id: song.id,
      title: song.title,
      artistName: song.artists?.[0]?.name || 'Unknown Artist',
      artistId: song.artists?.[0]?.channel_id || '',
      albumTitle: song.album?.name || '',
      coverImage: song.id ? `https://i.ytimg.com/vi/${song.id}/mqdefault.jpg` : (song.thumbnails?.[0]?.url || song.thumbnail?.url || 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIj48L3N2Zz4='),
      audioUrl: `/api/songs/stream/${song.id}`,
      duration: song.duration?.seconds || 180
    }));
  } catch (e) {
    console.warn('InnerTube releases fetch failed:', e.message);
    return [];
  }
};

export const getFeaturedPlaylists = async () => {
  // We can return the local curated playlists as featured playlists, which matches Spotify experience
  return mockDb.playlists.map(pl => ({
    id: pl.id,
    title: pl.title,
    description: pl.description,
    coverImage: mapCover(pl.id, pl.title)
  }));
};

export const getTrendingArtists = async () => {
  return mockDb.artists.map(art => ({
    id: art.id,
    name: art.name,
    followersCount: art.followersCount,
    isVerified: art.isVerified,
    image: mapCover(art.id, art.name)
  }));
};

export const getAudioStreamUrl = async (videoId) => {
  if (videoId.startsWith('mock_yt_')) {
    // Return local silent fallback file path
    return join(__dirname, '..', 'uploads', 'audio', 'default.mp3');
  }

  try {
    const client = await getClient();
    if (!client) {
      return join(__dirname, '..', 'uploads', 'audio', 'default.mp3');
    }

    const info = await client.getInfo(videoId);
    const format = info.chooseFormat({ type: 'audio', quality: 'best' });
    if (!format) {
      throw new Error('No streaming audio formats found');
    }
    
    // Check if format has a direct URL, otherwise decipher it using the player session
    let streamUrl = format.url;
    if (!streamUrl) {
      streamUrl = await format.decipher(client.session.player);
    }
    
    if (!streamUrl) {
      throw new Error('Failed to retrieve streaming URL from YouTube format');
    }
    
    return streamUrl;
  } catch (e) {
    console.error(`Failed to get YouTube audio stream URL for video ${videoId}:`, e.message);
    return join(__dirname, '..', 'uploads', 'audio', 'default.mp3');
  }
};
