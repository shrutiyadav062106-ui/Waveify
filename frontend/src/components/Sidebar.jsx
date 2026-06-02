import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Search, Library, Plus, LayoutDashboard, Settings, Music, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';

export const Sidebar = () => {
  const { user, isAdmin } = useAuth();
  const { userPlaylists, createPlaylist } = useLibrary();
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [playlistTitle, setPlaylistTitle] = useState('');
  const [playlistDesc, setPlaylistDesc] = useState('');
  const [playlistVisibility, setPlaylistVisibility] = useState('public');
  const [coverFile, setCoverFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!playlistTitle.trim()) return;

    setSubmitting(true);
    setError('');

    const res = await createPlaylist(playlistTitle, playlistDesc, playlistVisibility, coverFile);

    setSubmitting(false);
    if (res.success) {
      setShowCreateModal(false);
      setPlaylistTitle('');
      setPlaylistDesc('');
      setPlaylistVisibility('public');
      setCoverFile(null);
      navigate(`/playlist/${res.playlist.id}`);
    } else {
      setError(res.error || 'Failed to create playlist');
    }
  };

  return (
    <aside className="sidebar">
      <div>
        <div className="logo-container" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">
            <Music size={24} />
          </div>
          <span className="logo-text">Melodify</span>
        </div>

        <nav>
          <ul className="nav-links">
            <li>
              <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Home size={20} />
                <span>Home</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/search" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Search size={20} />
                <span>Search</span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/library" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Library size={20} />
                <span>Your Library</span>
              </NavLink>
            </li>
          </ul>
        </nav>

        {/* Playlists section */}
        {user && (
          <div style={{ marginTop: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 8px 12px 8px', color: 'var(--text-secondary)' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Playlists</span>
              <button 
                onClick={() => setShowCreateModal(true)} 
                className="btn-icon" 
                title="Create Playlist"
                style={{ padding: '4px' }}
              >
                <Plus size={18} />
              </button>
            </div>
            
            <ul className="nav-links" style={{ maxHeight: '200px', overflowY: 'auto', gap: '2px' }}>
              {userPlaylists.length === 0 ? (
                <li style={{ padding: '12px 14px', fontSize: '13px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  No playlists created yet.
                </li>
              ) : (
                userPlaylists.map(pl => (
                  <li key={pl.id}>
                    <NavLink to={`/playlist/${pl.id}`} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={{ padding: '8px 12px' }}>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {pl.title}
                      </span>
                    </NavLink>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {isAdmin && (
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={{ color: 'var(--accent-color)', fontWeight: '600' }}>
            <LayoutDashboard size={20} />
            <span>Admin Dashboard</span>
          </NavLink>
        )}
        <NavLink to="/settings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontFamily: 'Outfit' }}>Create Playlist</h2>
            {error && <div style={{ color: 'var(--danger-color)', fontSize: '13px' }}>{error}</div>}
            
            <form onSubmit={handleCreatePlaylist} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={playlistTitle}
                  onChange={(e) => setPlaylistTitle(e.target.value)}
                  placeholder="My Playlist #1"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-input"
                  value={playlistDesc}
                  onChange={(e) => setPlaylistDesc(e.target.value)}
                  placeholder="Give your playlist a cool description..."
                  rows="3"
                  style={{ resize: 'none' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Visibility</label>
                <select 
                  className="form-input"
                  value={playlistVisibility}
                  onChange={(e) => setPlaylistVisibility(e.target.value)}
                >
                  <option value="public">Public (Visible to everyone)</option>
                  <option value="private">Private (Only visible to you)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Cover Artwork</label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => setCoverFile(e.target.files[0])}
                  style={{ color: 'var(--text-secondary)', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};
