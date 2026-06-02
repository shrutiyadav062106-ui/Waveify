import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Heart, Award } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { DetailSkeleton, CardGridSkeleton } from '../components/SkeletonLoader';
import { safeStorage } from '../utils/storage';

export const GenrePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playSong } = useAudio();
  const { likedSongs, toggleLike, toggleFollow, followedArtists } = useLibrary();
  const { user } = useAuth();

  const [genreData, setGenreData] = useState(null);
  const [songs, setSongs] = useState([]);
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchGenreDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const headers = {};
      const token = safeStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/genres/${id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setGenreData(data.genre);
        setSongs(data.songs || []);
        setArtists(data.artists || []);
        setAlbums(data.albums || []);
        setPlaylists(data.playlists || []);
      } else {
        throw new Error('Failed to load details for this genre from the API.');
      }
    } catch (err) {
      console.error('Failed to load genre detail page:', err);
      setError(err.message || 'Failed to communicate with API server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGenreDetails();
  }, [id]);

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  if (loading) {
    return (
      <div className="main-content">
        <DetailSkeleton />
        <CardGridSkeleton count={4} />
      </div>
    );
  }

  if (error || !genreData) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Genre Not Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>{error || 'The requested genre could not be loaded.'}</p>
          <button className="btn btn-primary" onClick={fetchGenreDetails}>Retry Load</button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      {/* Genre Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        background: 'var(--accent-gradient)',
        padding: '32px',
        borderRadius: '16px',
        color: 'white',
        boxShadow: '0 8px 24px var(--shadow-color)'
      }}>
        <div style={{ width: '120px', height: '120px', borderRadius: '12px', overflow: 'hidden', flexShrink: 0, boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}>
          <img src={getMediaUrl(genreData.image, '/uploads/images/default_genre.png')} alt={genreData.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div>
          <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.8 }}>Genre Detail</span>
          <h1 style={{ fontSize: '42px', fontFamily: 'Outfit', fontWeight: '800', margin: '4px 0 0 0' }}>{genreData.name}</h1>
          <span style={{ fontSize: '14px', opacity: 0.9 }}>{songs.length} streaming tracks</span>
        </div>
      </div>

      {/* Songs section */}
      {songs.length > 0 && (
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '12px', fontFamily: 'Outfit' }}>Top Songs in {genreData.name}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
            {songs.map((song, idx) => {
              const liked = likedSongs.some(s => s.id === song.id);
              return (
                <div 
                  key={song.id} 
                  style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 16px', borderBottom: idx < songs.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}
                  onClick={() => playSong(song, songs)}
                >
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', width: '20px' }}>{idx + 1}</span>
                  <div className="card-img-wrapper" style={{ width: '40px', height: '40px', borderRadius: '4px', flexShrink: 0 }}>
                    <img src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  </div>
                  <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
                  </div>
                  {user && (
                    <button 
                      className="btn-icon" 
                      onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                      style={{ color: liked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '6px' }}
                    >
                      <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Artists section */}
      {artists.length > 0 && (
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '12px', fontFamily: 'Outfit' }}>Featured Artists</h2>
          <div className="cards-grid">
            {artists.map(art => {
              const following = followedArtists.some(a => a.id === art.id);
              return (
                <div key={art.id} className="card card-artist" onClick={() => navigate(`/artist/${art.id}`)}>
                  <div className="card-img-wrapper">
                    <img className="card-img" src={getMediaUrl(art.image, '/uploads/images/default_artist.png')} alt="" />
                  </div>
                  <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
                    {art.name}
                    {art.isVerified === 1 && <Award size={14} color="var(--accent-color)" fill="currentColor" />}
                  </h3>
                  {user && (
                    <button 
                      className="btn btn-secondary" 
                      onClick={(e) => { e.stopPropagation(); toggleFollow(art); }}
                      style={{ padding: '6px 12px', fontSize: '11px', width: '80%' }}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Albums section */}
      {albums.length > 0 && (
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '12px', fontFamily: 'Outfit' }}>Albums</h2>
          <div className="cards-grid">
            {albums.map(alb => (
              <div key={alb.id} className="card" onClick={() => navigate(`/album/${alb.id}`)}>
                <div className="card-img-wrapper">
                  <img className="card-img" src={getMediaUrl(alb.coverImage, '/uploads/images/default_cover.png')} alt="" />
                </div>
                <h3 className="card-title">{alb.title}</h3>
                <span className="card-subtitle">{alb.artistName}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Playlists section */}
      {playlists.length > 0 && (
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '12px', fontFamily: 'Outfit' }}>Playlists containing {genreData.name}</h2>
          <div className="cards-grid">
            {playlists.map(pl => (
              <div key={pl.id} className="card" onClick={() => navigate(`/playlist/${pl.id}`)}>
                <div className="card-img-wrapper">
                  <img className="card-img" src={getMediaUrl(pl.coverImage, '/uploads/images/default_playlist.png')} alt="" />
                </div>
                <h3 className="card-title">{pl.title}</h3>
                <span className="card-subtitle">{pl.description || 'Public playlist'}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
