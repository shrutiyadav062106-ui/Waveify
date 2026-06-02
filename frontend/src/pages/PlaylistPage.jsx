import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Heart, Trash2, Edit, Plus, Search, Check, Lock, Globe } from 'lucide-react';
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

export const PlaylistPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { playSong } = useAudio();
  const { 
    likedSongs, 
    toggleLike,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist
  } = useLibrary();
  const { user } = useAuth();

  const [playlistData, setPlaylistData] = useState(null);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editVisibility, setEditVisibility] = useState('public');
  const [editCover, setEditCover] = useState(null);
  const [saving, setSaving] = useState(false);

  // Add song states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const fetchPlaylistDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const headers = {};
      const token = safeStorage.getItem('token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/playlists/${id}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setPlaylistData(data.playlist);
        setSongs(data.songs || []);
      } else {
        throw new Error('Failed to retrieve playlist details from server.');
      }
    } catch (err) {
      console.error('Error fetching playlist page:', err);
      setError(err.message || 'API connection failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlaylistDetails();
  }, [id]);

  // Playlist search helper
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const searchTracks = async () => {
      setSearching(true);
      try {
        const response = await fetch(`http://localhost:5000/api/songs?search=${encodeURIComponent(searchQuery)}`);
        if (response.ok) {
          const data = await response.json();
          // Filter out songs already in playlist
          const existingIds = new Set(songs.map(s => s.id));
          setSearchResults(data.filter(s => !existingIds.has(s.id)));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setSearching(false);
      }
    };

    const delay = setTimeout(searchTracks, 300);
    return () => clearTimeout(delay);
  }, [searchQuery, songs]);

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  const handlePlayPlaylist = () => {
    if (songs.length > 0) {
      playSong(songs[0], songs);
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this playlist?')) {
      const res = await deletePlaylist(playlistData.id);
      if (res.success) {
        navigate('/library');
      }
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editTitle.trim()) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', editTitle);
      formData.append('description', editDesc || '');
      formData.append('visibility', editVisibility);
      if (editCover) {
        formData.append('coverImage', editCover);
      }

      const response = await fetch(`http://localhost:5000/api/playlists/${playlistData.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${safeStorage.getItem('token')}`
        },
        body: formData
      });

      if (response.ok) {
        const updated = await response.json();
        setPlaylistData(updated);
        setShowEditModal(false);
        setEditCover(null);
      } else {
        alert('Failed to update playlist details.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = () => {
    setEditTitle(playlistData.title);
    setEditDesc(playlistData.description || '');
    setEditVisibility(playlistData.visibility);
    setShowEditModal(true);
  };

  const handleAddSong = async (song) => {
    const res = await addSongToPlaylist(playlistData.id, song.id);
    if (res.success) {
      // Append song locally
      setSongs(prev => [...prev, song]);
      setSearchQuery('');
    } else {
      alert(res.error || 'Failed to add song.');
    }
  };

  const handleRemoveSong = async (e, songId) => {
    e.stopPropagation();
    if (window.confirm('Remove song from playlist?')) {
      const res = await removeSongFromPlaylist(playlistData.id, songId);
      if (res.success) {
        setSongs(prev => prev.filter(s => s.id !== songId));
      }
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !playlistData) {
    return (
      <div className="main-content" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', height: '60%' }}>
        <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', maxWidth: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', margin: 'auto' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Playlist Not Found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.4' }}>{error || 'The requested playlist could not be loaded.'}</p>
          <button className="btn btn-primary" onClick={fetchPlaylistDetails}>Retry Load</button>
        </div>
      </div>
    );
  }

  const isOwner = user && playlistData.ownerId === user.id;
  const isAdmin = user && user.role === 'admin';
  const canEdit = isOwner || isAdmin;

  return (
    <div className="main-content">
      {/* Playlist Details Header */}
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
          <img src={getMediaUrl(playlistData.coverImage, '/uploads/images/default_playlist.png')} alt={playlistData.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.05em' }}>Playlist</span>
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '2px 8px',
              borderRadius: '10px',
              fontSize: '10px',
              fontWeight: '600',
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-secondary)'
            }}>
              {playlistData.visibility === 'public' ? <Globe size={10} /> : <Lock size={10} />}
              {playlistData.visibility}
            </span>
          </div>
          <h1 style={{ fontSize: '36px', fontFamily: 'Outfit', fontWeight: '800', margin: 0 }}>{playlistData.title}</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{playlistData.description || 'No description provided.'}</p>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{playlistData.ownerName || 'System Generated'}</span>
            <span>•</span>
            <span>{songs.length} songs</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '16px' }}>
            {songs.length > 0 && (
              <button className="btn btn-primary" onClick={handlePlayPlaylist}>
                <Play size={16} fill="currentColor" />
                Play Playlist
              </button>
            )}
            {canEdit && (
              <>
                <button className="btn btn-secondary" onClick={openEditModal} style={{ padding: '8px 12px' }}>
                  <Edit size={16} />
                  Edit Details
                </button>
                <button className="btn btn-secondary" onClick={handleDelete} style={{ padding: '8px 12px', color: 'var(--danger-color)' }}>
                  <Trash2 size={16} />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Playlist Songs Table */}
      <section>
        <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
          {songs.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
              This playlist is currently empty. Add tracks using the search panel below!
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
                  <div className="card-img-wrapper" style={{ width: '40px', height: '40px', borderRadius: '4px', flexShrink: 0 }}>
                    <img src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  </div>
                  <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                    <div style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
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
                  {canEdit && (
                    <button 
                      className="btn-icon" 
                      onClick={(e) => handleRemoveSong(e, song.id)}
                      style={{ color: 'var(--danger-color)', padding: '6px' }}
                      title="Remove from playlist"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Recommended Add Songs Section */}
      {canEdit && (
        <section style={{
          marginTop: '20px',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '24px',
          backgroundColor: 'var(--bg-secondary)'
        }}>
          <h2 style={{ fontSize: '18px', marginBottom: '4px', fontFamily: 'Outfit' }}>Add songs to this playlist</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>Search from Melodify's database to append matching tracks</p>
          
          <div style={{ position: 'relative', width: '100%', maxWidth: '400px', marginBottom: '16px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
            <input 
              type="text" 
              className="form-input" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for titles, artists..."
              style={{ width: '100%', paddingLeft: '36px', height: '36px', borderRadius: '18px' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {searching ? (
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Searching...</span>
            ) : searchResults.length > 0 ? (
              searchResults.map(song => (
                <div key={song.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '4px', overflow: 'hidden', flexShrink: 0 }}>
                    <img src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  </div>
                  <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
                  </div>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => handleAddSong(song)}
                    style={{ padding: '4px 12px', fontSize: '11px', borderRadius: '12px' }}
                  >
                    <Plus size={12} />
                    Add
                  </button>
                </div>
              ))
            ) : searchQuery.trim() ? (
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>No matches found.</span>
            ) : null}
          </div>
        </section>
      )}

      {/* Edit Details Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'Outfit' }}>Edit Playlist Details</h2>
            
            <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows="3"
                  style={{ resize: 'none' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Visibility</label>
                <select 
                  className="form-input"
                  value={editVisibility}
                  onChange={(e) => setEditVisibility(e.target.value)}
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">New Cover Image</label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => setEditCover(e.target.files[0])}
                  style={{ color: 'var(--text-secondary)', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
