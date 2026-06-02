import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Heart, Award } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { CardGridSkeleton } from '../components/SkeletonLoader';

export const Home = () => {
  const { playSong } = useAudio();
  const { likedSongs, toggleLike } = useLibrary();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [featuredPlaylists, setFeaturedPlaylists] = useState([]);
  const [featuredSongs, setFeaturedSongs] = useState([]);
  const [trendingSongs, setTrendingSongs] = useState([]);
  const [newReleases, setNewReleases] = useState([]);
  const [artists, setArtists] = useState([]);
  const [genres, setGenres] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch playlists
      const playlistsRes = await fetch('http://localhost:5000/api/playlists?featured=true');
      if (!playlistsRes.ok) throw new Error('Failed to retrieve featured playlists.');
      const playlistsData = await playlistsRes.json();
      setFeaturedPlaylists(Array.isArray(playlistsData) ? playlistsData : []);

      // Fetch featured songs
      const featuredSongsRes = await fetch('http://localhost:5000/api/songs/featured');
      if (!featuredSongsRes.ok) throw new Error('Failed to retrieve featured tracks.');
      const featuredSongsData = await featuredSongsRes.json();
      setFeaturedSongs(Array.isArray(featuredSongsData) ? featuredSongsData : []);

      // Fetch trending songs
      const trendingRes = await fetch('http://localhost:5000/api/songs/trending');
      if (!trendingRes.ok) throw new Error('Failed to retrieve trending tracks.');
      const trendingData = await trendingRes.json();
      setTrendingSongs(Array.isArray(trendingData) ? trendingData : []);

      // Fetch new releases
      const newRes = await fetch('http://localhost:5000/api/songs/new');
      if (!newRes.ok) throw new Error('Failed to retrieve new releases.');
      const newData = await newRes.json();
      setNewReleases(Array.isArray(newData) ? newData : []);

      // Fetch artists
      const artistsRes = await fetch('http://localhost:5000/api/artists');
      if (!artistsRes.ok) throw new Error('Failed to retrieve artists list.');
      const artistsData = await artistsRes.json();
      setArtists(Array.isArray(artistsData) ? artistsData.slice(0, 6) : []);

      // Fetch genres
      const genresRes = await fetch('http://localhost:5000/api/genres');
      if (!genresRes.ok) throw new Error('Failed to retrieve genres list.');
      const genresData = await genresRes.json();
      setGenres(Array.isArray(genresData) ? genresData : []);

    } catch (err) {
      console.error('Failed to load homepage data:', err);
      setError(err.message || 'Connection to API server failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomeData();
  }, []);

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  const handlePlaySongClick = (song, list) => {
    playSong(song, list);
  };

  if (loading) {
    return (
      <div className="main-content">
        <h1 style={{ fontSize: '32px' }}>Welcome back</h1>
        <div>
          <h2 style={{ marginBottom: '16px' }}>Trending Tracks</h2>
          <CardGridSkeleton count={5} />
        </div>
        <div>
          <h2 style={{ marginBottom: '16px' }}>Explore Genres</h2>
          <CardGridSkeleton count={6} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <div style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger-color)', padding: '12px', borderRadius: '50%', display: 'flex' }}>
            <Play size={28} style={{ transform: 'rotate(90deg)' }} />
          </div>
          <h3 style={{ fontFamily: 'Outfit' }}>Connection Error</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>{error}</p>
          <button className="btn btn-primary" onClick={fetchHomeData}>Retry Load</button>
        </div>
      </div>
    );
  }

  const isDatabaseEmpty = featuredSongs.length === 0 && trendingSongs.length === 0 && newReleases.length === 0 && genres.length === 0;

  if (isDatabaseEmpty) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <div style={{ background: 'var(--bg-tertiary)', color: 'var(--accent-color)', padding: '12px', borderRadius: '50%', display: 'flex' }}>
            <Play size={28} />
          </div>
          <h3 style={{ fontFamily: 'Outfit' }}>No songs available yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>
            The Melodify catalog is currently empty. Connect as administrator to upload tracks, artists, and albums through the Admin Dashboard.
          </p>
          <button className="btn btn-primary" onClick={fetchHomeData}>Refresh Catalog</button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div style={{ background: 'var(--accent-gradient)', padding: '36px', borderRadius: '16px', color: 'white', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: '0 8px 24px rgba(139, 92, 246, 0.2)' }}>
        <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.1em' }}>FEATURED PLATFORM</span>
        <h1 style={{ fontSize: '38px', fontFamily: 'Outfit', fontWeight: '800', margin: 0, lineHeight: '1.1' }}>
          Discover Music that Speaks to You
        </h1>
        <p style={{ opacity: 0.85, fontSize: '15px', maxWidth: '600px', lineHeight: '1.5' }}>
          Stream the latest trending songs, explore custom genres, follow your favorite verified artists, and build your own perfect audio library on Melodify.
        </p>
      </div>

      {/* Featured Playlists */}
      {featuredPlaylists.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>Featured Playlists</h2>
          <div className="cards-grid">
            {featuredPlaylists.map(pl => (
              <div key={pl.id} className="card" onClick={() => navigate(`/playlist/${pl.id}`)}>
                <div className="card-img-wrapper">
                  <img 
                    className="card-img" 
                    src={getMediaUrl(pl.coverImage, '/uploads/images/default_playlist.png')} 
                    onError={(e) => { e.target.src = '/uploads/images/default_playlist.png'; }}
                    alt={pl.title} 
                  />
                </div>
                <h3 className="card-title">{pl.title}</h3>
                <span className="card-subtitle">{pl.description || 'Curated playlist'}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Songs */}
      {featuredSongs.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>Featured Songs</h2>
          <div className="cards-grid">
            {featuredSongs.map(song => {
              const liked = likedSongs.some(s => s.id === song.id);
              return (
                <div key={song.id} className="card" onClick={() => handlePlaySongClick(song, featuredSongs)}>
                  <div className="card-img-wrapper">
                    <img 
                      className="card-img" 
                      src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} 
                      onError={(e) => { e.target.src = '/uploads/images/default_cover.png'; }}
                      alt={song.title} 
                    />
                    <button 
                      className="card-play-btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlaySongClick(song, featuredSongs);
                      }}
                      title="Play track"
                    >
                      <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px' }}>
                    <div style={{ overflow: 'hidden', flexGrow: 1 }}>
                      <h3 className="card-title" title={song.title}>{song.title}</h3>
                      <span 
                        className="card-subtitle" 
                        onClick={(e) => { e.stopPropagation(); navigate(`/artist/${song.artistId}`); }}
                        style={{ cursor: 'pointer' }}
                      >
                        {song.artistName}
                      </span>
                    </div>
                    {user && (
                      <button 
                        className="btn-icon" 
                        onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                        style={{ color: liked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '4px' }}
                      >
                        <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      {trendingSongs.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>Trending Tracks</h2>
          <div className="cards-grid">
            {trendingSongs.map(song => {
              const liked = likedSongs.some(s => s.id === song.id);
              return (
                <div key={song.id} className="card" onClick={() => handlePlaySongClick(song, trendingSongs)}>
                  {/* Click card leads to details, or we can play on the play button overlay */}
                  <div className="card-img-wrapper">
                    <img 
                      className="card-img" 
                      src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} 
                      onError={(e) => { e.target.src = '/uploads/images/default_cover.png'; }}
                      alt={song.title} 
                    />
                    <button 
                      className="card-play-btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlaySongClick(song, trendingSongs);
                      }}
                      title="Play track"
                    >
                      <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px' }}>
                    <div style={{ overflow: 'hidden', flexGrow: 1 }}>
                      <h3 className="card-title" title={song.title}>{song.title}</h3>
                      <span 
                        className="card-subtitle" 
                        onClick={(e) => { e.stopPropagation(); navigate(`/artist/${song.artistId}`); }}
                        style={{ cursor: 'pointer' }}
                      >
                        {song.artistName}
                      </span>
                    </div>
                    {user && (
                      <button 
                        className="btn-icon" 
                        onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                        style={{ color: liked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '4px' }}
                      >
                        <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Explore Genres */}
      {genres.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>Explore Genres</h2>
          <div className="cards-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
            {genres.map(genre => (
              <div 
                key={genre.id} 
                className="card" 
                onClick={() => navigate(`/genre/${genre.id}`)}
                style={{
                  background: 'var(--bg-tertiary)',
                  padding: '12px',
                  alignItems: 'center',
                  textAlign: 'center'
                }}
              >
                <div className="card-img-wrapper" style={{ width: '80%', borderRadius: '12px' }}>
                  <img 
                    className="card-img" 
                    src={getMediaUrl(genre.image, '/uploads/images/default_genre.png')} 
                    onError={(e) => { e.target.src = '/uploads/images/default_genre.png'; }}
                    alt={genre.name} 
                  />
                </div>
                <h3 className="card-title" style={{ marginTop: '8px', fontSize: '14px', fontWeight: '700' }}>{genre.name}</h3>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* New Releases */}
      {newReleases.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>New Releases</h2>
          <div className="cards-grid">
            {newReleases.map(song => {
              const liked = likedSongs.some(s => s.id === song.id);
              return (
                <div key={song.id} className="card" onClick={() => handlePlaySongClick(song, newReleases)}>
                  <div className="card-img-wrapper">
                    <img 
                      className="card-img" 
                      src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} 
                      onError={(e) => { e.target.src = '/uploads/images/default_cover.png'; }}
                      alt={song.title} 
                    />
                    <button 
                      className="card-play-btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlaySongClick(song, newReleases);
                      }}
                      title="Play track"
                    >
                      <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                    </button>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px' }}>
                    <div style={{ overflow: 'hidden', flexGrow: 1 }}>
                      <h3 className="card-title" title={song.title}>{song.title}</h3>
                      <span 
                        className="card-subtitle" 
                        onClick={(e) => { e.stopPropagation(); navigate(`/artist/${song.artistId}`); }}
                        style={{ cursor: 'pointer' }}
                      >
                        {song.artistName}
                      </span>
                    </div>
                    {user && (
                      <button 
                        className="btn-icon" 
                        onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                        style={{ color: liked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '4px' }}
                      >
                        <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Top Artists */}
      {artists.length > 0 && (
        <section>
          <h2 style={{ marginBottom: '16px', fontFamily: 'Outfit', fontSize: '22px' }}>Top Artists</h2>
          <div className="cards-grid">
            {artists.map(art => (
              <div 
                key={art.id} 
                className="card card-artist" 
                onClick={() => navigate(`/artist/${art.id}`)}
              >
                <div className="card-img-wrapper">
                  <img 
                    className="card-img" 
                    src={getMediaUrl(art.image, '/uploads/images/default_artist.png')} 
                    onError={(e) => { e.target.src = '/uploads/images/default_artist.png'; }}
                    alt={art.name} 
                  />
                </div>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
                  {art.name}
                  {art.isVerified === 1 && (
                    <Award size={14} color="var(--accent-color)" fill="currentColor" title="Verified Artist" />
                  )}
                </h3>
                <span className="card-subtitle">{art.followersCount} followers</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
