import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Heart, Disc, Calendar } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { DetailSkeleton } from '../components/SkeletonLoader';
import { safeStorage } from '../utils/storage';

const formatTime = (seconds) => {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export const AlbumPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playSong } = useAudio();
  const { likedSongs, toggleLike } = useLibrary();
  const { user } = useAuth();

  const [albumData, setAlbumData] = useState(null);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAlbumDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const headers = {};
      const token = safeStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/albums/${id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setAlbumData(data.album);
        setSongs(data.songs || []);
      } else {
        throw new Error('Failed to load details for this album from the API.');
      }
    } catch (err) {
      console.error('Failed to load album page:', err);
      setError(err.message || 'API connection failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlbumDetails();
  }, [id]);

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  const handlePlayAlbum = () => {
    if (songs.length > 0) {
      playSong(songs[0], songs);
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !albumData) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Album Not Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>{error || 'The requested album could not be loaded.'}</p>
          <button className="btn btn-primary" onClick={fetchAlbumDetails}>Retry Load</button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      {/* Album Details Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: '24px',
        background: 'linear-gradient(180deg, var(--bg-tertiary) 0%, var(--bg-primary) 100%)',
        padding: '24px',
        borderRadius: '16px',
        border: '1px solid var(--border-color)'
      }}>
        <div style={{ width: '180px', height: '180px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', flexShrink: 0 }}>
          <img src={getMediaUrl(albumData.coverImage, '/uploads/images/default_cover.png')} alt={albumData.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
          <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>Album</span>
          <h1 style={{ fontSize: '36px', fontFamily: 'Outfit', fontWeight: '800', margin: 0 }}>{albumData.title}</h1>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            <span 
              onClick={() => navigate(`/artist/${albumData.artistId}`)}
              style={{ fontWeight: '600', color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              {albumData.artistName || 'Unknown Artist'}
            </span>
            <span>•</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={14} />
              {albumData.releaseDate || 'Unknown Date'}
            </span>
            <span>•</span>
            <span>{songs.length} songs</span>
          </div>

          {songs.length > 0 && (
            <button 
              className="btn btn-primary" 
              onClick={handlePlayAlbum}
              style={{ marginTop: '12px', alignSelf: 'flex-start' }}
            >
              <Play size={16} fill="currentColor" />
              Play Album
            </button>
          )}
        </div>
      </div>

      {/* Songs List */}
      <section>
        <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
          {songs.length === 0 ? (
            <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              No tracks in this album yet.
            </div>
          ) : (
            songs.map((song, idx) => {
              const liked = likedSongs.some(s => s.id === song.id);
              return (
                <div 
                  key={song.id} 
                  style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 16px', borderBottom: idx < songs.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}
                  onClick={() => playSong(song, songs)}
                >
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', width: '20px' }}>{idx + 1}</span>
                  <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{albumData.artistName}</div>
                  </div>
                  
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{formatTime(song.duration)}</span>
                  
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
            })
          )}
        </div>
      </section>
    </div>
  );
};
