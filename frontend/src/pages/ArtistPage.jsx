import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Heart, Award, Users } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { DetailSkeleton } from '../components/SkeletonLoader';
import { safeStorage } from '../utils/storage';

export const ArtistPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playSong } = useAudio();
  const { likedSongs, toggleLike, toggleFollow, followedArtists } = useLibrary();
  const { user } = useAuth();

  const [artist, setArtist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchArtistDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const headers = {};
      const token = safeStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/artists/${id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setArtist(data.artist);
        setSongs(data.songs || []);
        setAlbums(data.albums || []);
      } else {
        throw new Error('Failed to retrieve artist details from server API.');
      }
    } catch (err) {
      console.error('Failed to load artist detail page:', err);
      setError(err.message || 'Connection failure to database backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArtistDetails();
  }, [id]);

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  if (loading) {
    return (
      <div className="main-content">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Artist Profile Not Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>{error || 'The requested artist profile could not be loaded.'}</p>
          <button className="btn btn-primary" onClick={fetchArtistDetails}>Retry Load</button>
        </div>
      </div>
    );
  }

  const isFollowing = followedArtists.some(a => a.id === artist.id);

  return (
    <div className="main-content">
      {/* Artist Header Banner */}
      <div style={{
        position: 'relative',
        height: '240px',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 8px 24px var(--shadow-color)',
        display: 'flex',
        alignItems: 'flex-end',
        padding: '32px'
      }}>
        {/* Background Blurred Banner Image */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.2) 100%), url(${getMediaUrl(artist.image, '/uploads/images/default_artist.png')})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(2px) brightness(0.85)',
          zIndex: 1
        }}></div>

        {/* Foreground Info */}
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: '20px', color: 'white', width: '100%' }}>
          <img 
            src={getMediaUrl(artist.image, '/uploads/images/default_artist.png')} 
            alt={artist.name} 
            style={{ width: '96px', height: '96px', borderRadius: '50%', objectFit: 'cover', border: '3px solid white', boxShadow: '0 4px 10px rgba(0,0,0,0.4)', flexShrink: 0 }} 
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexGrow: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {artist.isVerified === 1 && (
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'var(--accent-color)',
                  color: 'white',
                  padding: '3px 8px',
                  borderRadius: '20px',
                  fontSize: '10px',
                  fontWeight: '700',
                  textTransform: 'uppercase'
                }}>
                  <Award size={12} fill="currentColor" />
                  Verified Artist
                </span>
              )}
            </div>
            <h1 style={{ fontSize: '38px', fontFamily: 'Outfit', fontWeight: '800', margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>{artist.name}</h1>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', opacity: 0.9, textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Users size={14} />
                {artist.followersCount} Followers
              </span>
            </div>
          </div>

          {user && (
            <button 
              className={`btn ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
              onClick={() => toggleFollow(artist)}
              style={{
                backgroundColor: isFollowing ? 'rgba(255,255,255,0.2)' : 'var(--accent-color)',
                border: isFollowing ? '1px solid white' : 'none',
                color: 'white',
                backdropFilter: isFollowing ? 'blur(4px)' : 'none',
                boxShadow: 'none'
              }}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>
      </div>

      {/* Biography */}
      {artist.bio && (
        <section style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px' }}>
          <h2 style={{ fontSize: '16px', textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '8px', letterSpacing: '0.05em' }}>About the Artist</h2>
          <p style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--text-primary)' }}>{artist.bio}</p>
        </section>
      )}

      {/* Songs section */}
      {songs.length > 0 && (
        <section>
          <h2 style={{ fontSize: '20px', marginBottom: '12px', fontFamily: 'Outfit' }}>Popular Tracks</h2>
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
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.genreName || 'Music'}</div>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.playCount} plays</span>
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
                <span className="card-subtitle">Released {alb.releaseDate ? alb.releaseDate.split('-')[0] : 'Unknown'}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
