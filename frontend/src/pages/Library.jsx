import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, User, ListMusic, History, Play, Music, Award } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAudio } from '../contexts/AudioContext';
import { ListSkeleton } from '../components/SkeletonLoader';

export const Library = () => {
  const { user } = useAuth();
  const { 
    likedSongs, 
    followedArtists, 
    userPlaylists, 
    recentlyPlayed, 
    loading,
    error,
    loadLibrary,
    toggleLike
  } = useLibrary();
  
  const { playSong } = useAudio();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('playlists'); // 'playlists' | 'songs' | 'artists' | 'history'

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  // If user is guest, show auth prompt
  if (!user) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '80%' }}>
        <div style={{
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '16px',
          padding: '40px 32px',
          maxWidth: '420px',
          boxShadow: '0 8px 24px var(--shadow-color)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px'
        }}>
          <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '50%', color: 'var(--accent-color)' }}>
            <Heart size={36} fill="currentColor" />
          </div>
          <h2 style={{ fontFamily: 'Outfit' }}>Your Music Library</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.5' }}>
            Sign in to like tracks, follow artists, create customized playlists, and log your listening history.
          </p>
          <button 
            className="btn btn-primary" 
            onClick={() => {
              // Trigger click on the sign in button or show the sign-in modal
              // For simplicity, we can redirect or show the login simulation modal directly
              // Topbar handles login, so we tell them to click Login in Topbar
              alert("Please click the 'Sign in with Google' button in the top right to get started!");
            }}
            style={{ marginTop: '8px' }}
          >
            Get Started
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      <h1 style={{ fontSize: '32px', fontFamily: 'Outfit' }}>Your Library</h1>

      {/* Library Tabs */}
      <div style={{ display: 'flex', gap: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '2px' }}>
        {[
          { id: 'playlists', label: 'Playlists', icon: <ListMusic size={16} /> },
          { id: 'songs', label: 'Liked Songs', icon: <Heart size={16} /> },
          { id: 'artists', label: 'Followed Artists', icon: <User size={16} /> },
          { id: 'history', label: 'Recently Played', icon: <History size={16} /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === tab.id ? '700' : '500',
              fontSize: '15px',
              padding: '12px 4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: activeTab === tab.id ? '3px solid var(--accent-color)' : '3px solid transparent',
              transition: 'all 0.2s ease'
            }}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {error ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', marginTop: '20px', gap: '12px' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Library Connection Error</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '400px' }}>
            {error}
          </p>
          <button className="btn btn-primary" onClick={loadLibrary}>
            Retry Load
          </button>
        </div>
      ) : loading ? (
        <ListSkeleton count={4} />
      ) : (
        <div style={{ marginTop: '8px' }}>
          
          {/* Playlists Tab */}
          {activeTab === 'playlists' && (
            <div>
              {userPlaylists.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  You haven't created any playlists yet. Start creating one from the sidebar!
                </div>
              ) : (
                <div className="cards-grid">
                  {userPlaylists.map(pl => (
                    <div key={pl.id} className="card" onClick={() => navigate(`/playlist/${pl.id}`)}>
                      <div className="card-img-wrapper">
                        <img 
                          className="card-img" 
                          src={getMediaUrl(pl.coverImage, '/uploads/images/default_playlist.png')} 
                          alt={pl.title} 
                        />
                      </div>
                      <h3 className="card-title">{pl.title}</h3>
                      <span className="card-subtitle">{pl.visibility === 'public' ? 'Public Playlist' : 'Private Playlist'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Liked Songs Tab */}
          {activeTab === 'songs' && (
            <div>
              {likedSongs.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Songs you like will appear here. Start browsing and clicking the heart button!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
                  {likedSongs.map((song, idx) => (
                    <div 
                      key={song.id} 
                      style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 16px', borderBottom: idx < likedSongs.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}
                      onClick={() => playSong(song, likedSongs)}
                    >
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)', width: '20px' }}>{idx + 1}</span>
                      <div className="card-img-wrapper" style={{ width: '40px', height: '40px', borderRadius: '4px', flexShrink: 0 }}>
                        <img src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                      </div>
                      <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                        <div style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
                      </div>
                      <button 
                        className="btn-icon" 
                        onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                        style={{ color: 'var(--accent-color)', padding: '6px' }}
                      >
                        <Heart size={16} fill="currentColor" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Followed Artists Tab */}
          {activeTab === 'artists' && (
            <div>
              {followedArtists.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  You aren't following any artists yet. Find artists you love and follow them!
                </div>
              ) : (
                <div className="cards-grid">
                  {followedArtists.map(art => (
                    <div key={art.id} className="card card-artist" onClick={() => navigate(`/artist/${art.id}`)}>
                      <div className="card-img-wrapper">
                        <img className="card-img" src={getMediaUrl(art.image, '/uploads/images/default_artist.png')} alt="" />
                      </div>
                      <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {art.name}
                        {art.isVerified === 1 && <Award size={14} color="var(--accent-color)" fill="currentColor" />}
                      </h3>
                      <span className="card-subtitle">{art.followersCount} followers</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Recently Played History Tab */}
          {activeTab === 'history' && (
            <div>
              {recentlyPlayed.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Your streaming history is empty. Listen to some tracks and they'll show up here!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
                  {recentlyPlayed.map((song, idx) => {
                    const liked = likedSongs.some(s => s.id === song.id);
                    return (
                      <div 
                        key={`${song.id}_history_${idx}`} 
                        style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 16px', borderBottom: idx < recentlyPlayed.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}
                        onClick={() => playSong(song, recentlyPlayed)}
                      >
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', width: '20px' }}>{idx + 1}</span>
                        <div className="card-img-wrapper" style={{ width: '40px', height: '40px', borderRadius: '4px', flexShrink: 0 }}>
                          <img src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                        </div>
                        <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                          <div style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
                        </div>
                        <button 
                          className="btn-icon" 
                          onClick={(e) => { e.stopPropagation(); toggleLike(song); }}
                          style={{ color: liked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '6px' }}
                        >
                          <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
