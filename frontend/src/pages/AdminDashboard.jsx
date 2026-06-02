import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Music, User, Disc, Radio, Users, Activity, Plus, Edit, Trash2, ShieldCheck, ShieldAlert, Check, X, AlertTriangle, ListMusic } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ListSkeleton } from '../components/SkeletonLoader';

export const AdminDashboard = () => {
  const { user, isAdmin, token } = useAuth();
  const navigate = useNavigate();

  // Redirect non-admins
  useEffect(() => {
    if (!isAdmin) {
      alert('Access Denied. Administrator credentials required.');
      navigate('/');
    }
  }, [isAdmin, navigate]);

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'songs' | 'artists' | 'albums' | 'genres' | 'playlists' | 'users'
  
  // Data lists
  const [stats, setStats] = useState(null);
  const [songsList, setSongsList] = useState([]);
  const [artistsList, setArtistsList] = useState([]);
  const [albumsList, setAlbumsList] = useState([]);
  const [genresList, setGenresList] = useState([]);
  const [playlistsList, setPlaylistsList] = useState([]);
  const [usersList, setUsersList] = useState([]);

  // Load states
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');

  // Form Modals states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState(''); // 'createSong' | 'editSong' | 'createArtist' | 'editArtist' | 'createAlbum' | 'editAlbum' | 'createGenre' | 'editGenre'
  const [selectedItem, setSelectedItem] = useState(null);

  // Reusable Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formBio, setFormBio] = useState('');
  const [formReleaseDate, setFormReleaseDate] = useState('');
  const [formArtistId, setFormArtistId] = useState('');
  const [formAlbumId, setFormAlbumId] = useState('');
  const [formGenreId, setFormGenreId] = useState('');
  const [formDuration, setFormDuration] = useState('0');
  const [formIsPublished, setFormIsPublished] = useState(1);
  const [formIsVerified, setFormIsVerified] = useState(0);

  // Upload files
  const [fileAudio, setFileAudio] = useState(null);
  const [fileCover, setFileCover] = useState(null);
  const [fileImage, setFileImage] = useState(null);

  // Error/Submitting states
  const [formError, setFormError] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  const fetchDashboardData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setDashboardError('');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Stats
      const statsRes = await fetch('http://localhost:5000/api/analytics/dashboard', { headers });
      if (!statsRes.ok) throw new Error('Failed to retrieve dashboard analytics metrics.');
      const statsData = await statsRes.json();
      setStats(statsData);

      // Songs
      const songsRes = await fetch('http://localhost:5000/api/songs', { headers });
      if (!songsRes.ok) throw new Error('Failed to retrieve catalog songs.');
      setSongsList(await songsRes.json());

      // Artists
      const artistsRes = await fetch('http://localhost:5000/api/artists', { headers });
      if (!artistsRes.ok) throw new Error('Failed to retrieve catalog artists.');
      setArtistsList(await artistsRes.json());

      // Albums
      const albumsRes = await fetch('http://localhost:5000/api/albums', { headers });
      if (!albumsRes.ok) throw new Error('Failed to retrieve catalog albums.');
      setAlbumsList(await albumsRes.json());

      // Genres
      const genresRes = await fetch('http://localhost:5000/api/genres', { headers });
      if (!genresRes.ok) throw new Error('Failed to retrieve catalog genres.');
      setGenresList(await genresRes.json());

      // Playlists
      const playlistsRes = await fetch('http://localhost:5000/api/playlists', { headers });
      if (!playlistsRes.ok) throw new Error('Failed to retrieve catalog playlists.');
      setPlaylistsList(await playlistsRes.json());

      // Users
      const usersRes = await fetch('http://localhost:5000/api/users', { headers });
      if (!usersRes.ok) throw new Error('Failed to retrieve users details.');
      setUsersList(await usersRes.json());

    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setDashboardError(err.message || 'API connection failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const handleOpenCreateModal = (type) => {
    setModalType(type);
    setSelectedItem(null);
    setFormTitle('');
    setFormBio('');
    setFormReleaseDate('');
    setFormArtistId('');
    setFormAlbumId('');
    setFormGenreId('');
    setFormDuration('0');
    setFormIsPublished(1);
    setFormIsVerified(0);
    setFileAudio(null);
    setFileCover(null);
    setFileImage(null);
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEditModal = (type, item) => {
    setModalType(type);
    setSelectedItem(item);
    setFormError('');
    setFileAudio(null);
    setFileCover(null);
    setFileImage(null);

    if (type === 'editSong') {
      setFormTitle(item.title);
      setFormArtistId(item.artistId || '');
      setFormAlbumId(item.albumId || '');
      setFormGenreId(item.genreId || '');
      setFormDuration(item.duration.toString());
      setFormIsPublished(item.isPublished);
    } else if (type === 'editArtist') {
      setFormTitle(item.name);
      setFormBio(item.bio || '');
      setFormIsVerified(item.isVerified);
    } else if (type === 'editAlbum') {
      setFormTitle(item.title);
      setFormReleaseDate(item.releaseDate || '');
      setFormArtistId(item.artistId || '');
    } else if (type === 'editGenre') {
      setFormTitle(item.name);
    }
    
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');

    try {
      const formData = new FormData();
      let url = '';
      let method = 'POST';

      if (modalType === 'createSong' || modalType === 'editSong') {
        formData.append('title', formTitle);
        formData.append('artistId', formArtistId);
        formData.append('albumId', formAlbumId);
        formData.append('genreId', formGenreId);
        formData.append('duration', formDuration);
        formData.append('isPublished', formIsPublished);
        if (fileAudio) formData.append('audio', fileAudio);
        if (fileCover) formData.append('coverImage', fileCover);

        url = modalType === 'createSong' 
          ? 'http://localhost:5000/api/songs' 
          : `http://localhost:5000/api/songs/${selectedItem.id}`;
        method = modalType === 'createSong' ? 'POST' : 'PUT';

      } else if (modalType === 'createArtist' || modalType === 'editArtist') {
        formData.append('name', formTitle);
        formData.append('bio', formBio);
        formData.append('isVerified', formIsVerified);
        if (fileImage) formData.append('image', fileImage);

        url = modalType === 'createArtist' 
          ? 'http://localhost:5000/api/artists' 
          : `http://localhost:5000/api/artists/${selectedItem.id}`;
        method = modalType === 'createArtist' ? 'POST' : 'PUT';

      } else if (modalType === 'createAlbum' || modalType === 'editAlbum') {
        formData.append('title', formTitle);
        formData.append('releaseDate', formReleaseDate);
        formData.append('artistId', formArtistId);
        if (fileCover) formData.append('coverImage', fileCover);

        url = modalType === 'createAlbum' 
          ? 'http://localhost:5000/api/albums' 
          : `http://localhost:5000/api/albums/${selectedItem.id}`;
        method = modalType === 'createAlbum' ? 'POST' : 'PUT';

      } else if (modalType === 'createGenre' || modalType === 'editGenre') {
        formData.append('name', formTitle);
        if (fileImage) formData.append('image', fileImage);

        url = modalType === 'createGenre' 
          ? 'http://localhost:5000/api/genres' 
          : `http://localhost:5000/api/genres/${selectedItem.id}`;
        method = modalType === 'createGenre' ? 'POST' : 'PUT';
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        setShowModal(false);
        fetchDashboardData(); // Reload list
      } else {
        const errData = await response.json();
        setFormError(errData.error || 'Server error occurred.');
      }
    } catch (err) {
      console.error(err);
      setFormError('Network communication error.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteItem = async (type, itemId) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;

    try {
      const response = await fetch(`http://localhost:5000/api/${type}s/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        fetchDashboardData();
      } else {
        const err = await response.json();
        alert(err.error || 'Delete failed.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleUserStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended';
    if (!window.confirm(`Are you sure you want to ${nextStatus === 'suspended' ? 'SUSPEND' : 'RESTORE'} this user?`)) return;

    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus })
      });

      if (response.ok) {
        setUsersList(prev => prev.map(u => u.id === userId ? { ...u, status: nextStatus } : u));
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to update user status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTogglePlaylistFeatured = async (playlistId, currentFeatured) => {
    try {
      const response = await fetch(`http://localhost:5000/api/playlists/${playlistId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isFeatured: currentFeatured === 1 ? 0 : 1 })
      });

      if (response.ok) {
        fetchDashboardData();
      } else {
        const err = await response.json();
        alert(err.error || 'Failed to update playlist status.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  if (!isAdmin) return null;

  return (
    <div className="main-content">
      {/* Dashboard Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontFamily: 'Outfit', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={32} color="var(--accent-color)" />
            Admin Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Manage catalog assets, playlists, and user access states.</p>
        </div>
      </div>

      {/* Tab Selectors */}
      <div style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '2px', flexWrap: 'wrap' }}>
        {[
          { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
          { id: 'songs', label: 'Songs', icon: <Music size={16} /> },
          { id: 'artists', label: 'Artists', icon: <User size={16} /> },
          { id: 'albums', label: 'Albums', icon: <Disc size={16} /> },
          { id: 'genres', label: 'Genres', icon: <Radio size={16} /> },
          { id: 'playlists', label: 'Playlists', icon: <ListMusic size={16} /> },
          { id: 'users', label: 'Users', icon: <Users size={16} /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: activeTab === tab.id ? '700' : '500',
              fontSize: '14px',
              padding: '12px 14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              borderBottom: activeTab === tab.id ? '3px solid var(--accent-color)' : '3px solid transparent'
            }}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {loading && !stats ? (
        <ListSkeleton count={4} />
      ) : dashboardError ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px',
          textAlign: 'center',
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          marginTop: '20px',
          gap: '12px'
        }}>
          <AlertTriangle size={32} color="var(--danger-color)" />
          <h3 style={{ fontFamily: 'Outfit' }}>Failed to Load Dashboard Data</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '400px' }}>
            {dashboardError}
          </p>
          <button className="btn btn-primary" onClick={fetchDashboardData}>
            Retry Load
          </button>
        </div>
      ) : (
        <div style={{ marginTop: '12px' }}>
          
          {/* Tab 1: OVERVIEW */}
          {activeTab === 'overview' && stats && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              {/* Metrics Grid */}
              <div className="admin-metrics-grid">
                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.songs}</span>
                    <span className="metric-label">Total Songs</span>
                  </div>
                  <div className="metric-icon"><Music size={22} /></div>
                </div>

                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.artists}</span>
                    <span className="metric-label">Total Artists</span>
                  </div>
                  <div className="metric-icon"><User size={22} /></div>
                </div>

                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.albums}</span>
                    <span className="metric-label">Total Albums</span>
                  </div>
                  <div className="metric-icon"><Disc size={22} /></div>
                </div>

                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.streams}</span>
                    <span className="metric-label">Total Streams</span>
                  </div>
                  <div className="metric-icon"><Activity size={22} /></div>
                </div>

                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.users}</span>
                    <span className="metric-label">Total Users</span>
                  </div>
                  <div className="metric-icon"><Users size={22} /></div>
                </div>

                <div className="admin-metric-card">
                  <div className="metric-text">
                    <span className="metric-value">{stats.counts.activeUsers}</span>
                    <span className="metric-label">Active (7d)</span>
                  </div>
                  <div className="metric-icon"><Activity size={22} color="var(--success-color)" /></div>
                </div>
              </div>

              {/* Streaming Charts / Tables */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px' }}>
                  <h3 style={{ marginBottom: '12px', fontFamily: 'Outfit' }}>Top 5 Streamed Songs</h3>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {stats.topSongs.map((song, i) => (
                      <li key={song.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                        <span style={{ fontWeight: '700', width: '15px' }}>{i + 1}</span>
                        <img src={getMediaUrl(song.coverImage, '')} style={{ width: '32px', height: '32px', borderRadius: '4px', objectFit: 'cover' }} alt="" />
                        <div style={{ flexGrow: 1 }}>
                          <div style={{ fontWeight: '600' }}>{song.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{song.artistName}</div>
                        </div>
                        <span style={{ fontWeight: '600' }}>{song.playCount} streams</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px' }}>
                  <h3 style={{ marginBottom: '12px', fontFamily: 'Outfit' }}>Top 5 Followed Artists</h3>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {stats.topArtists.map((artist, i) => (
                      <li key={artist.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                        <span style={{ fontWeight: '700', width: '15px' }}>{i + 1}</span>
                        <img src={getMediaUrl(artist.image, '')} style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} alt="" />
                        <div style={{ flexGrow: 1 }}>
                          <div style={{ fontWeight: '600' }}>{artist.name}</div>
                        </div>
                        <span style={{ fontWeight: '600' }}>{artist.followersCount} followers</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: SONGS */}
          {activeTab === 'songs' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontFamily: 'Outfit' }}>Song Library</h3>
                <button className="btn btn-primary" onClick={() => handleOpenCreateModal('createSong')}>
                  <Plus size={16} />
                  Upload Song
                </button>
              </div>

              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Cover</th>
                      <th>Title</th>
                      <th>Artist</th>
                      <th>Album</th>
                      <th>Genre</th>
                      <th>Plays</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {songsList.length === 0 ? (
                      <tr>
                        <td colSpan="8" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No songs available. Upload a song to get started!
                        </td>
                      </tr>
                    ) : (
                      songsList.map(song => (
                        <tr key={song.id}>
                          <td>
                            <img src={getMediaUrl(song.coverImage, '')} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '600' }}>{song.title}</td>
                          <td>{song.artistName || 'Unknown'}</td>
                          <td>{song.albumTitle || 'None'}</td>
                          <td>{song.genreName || 'None'}</td>
                          <td>{song.playCount}</td>
                          <td>
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '10px',
                              fontSize: '11px',
                              fontWeight: '600',
                              backgroundColor: song.isPublished ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                              color: song.isPublished ? 'var(--success-color)' : 'var(--warning-color)'
                            }}>
                              {song.isPublished ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn-icon" onClick={() => handleOpenEditModal('editSong', song)} title="Edit"><Edit size={16} /></button>
                              <button className="btn-icon" onClick={() => handleDeleteItem('song', song.id)} style={{ color: 'var(--danger-color)' }} title="Delete"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: ARTISTS */}
          {activeTab === 'artists' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontFamily: 'Outfit' }}>Artists List</h3>
                <button className="btn btn-primary" onClick={() => handleOpenCreateModal('createArtist')}>
                  <Plus size={16} />
                  Add Artist
                </button>
              </div>

              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Avatar</th>
                      <th>Name</th>
                      <th>Bio</th>
                      <th>Followers</th>
                      <th>Verified</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {artistsList.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No artists available. Add an artist to get started!
                        </td>
                      </tr>
                    ) : (
                      artistsList.map(art => (
                        <tr key={art.id}>
                          <td>
                            <img src={getMediaUrl(art.image, '')} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '600' }}>{art.name}</td>
                          <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{art.bio || '-'}</td>
                          <td>{art.followersCount}</td>
                          <td>{art.isVerified ? 'Yes ✅' : 'No'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn-icon" onClick={() => handleOpenEditModal('editArtist', art)} title="Edit"><Edit size={16} /></button>
                              <button className="btn-icon" onClick={() => handleDeleteItem('artist', art.id)} style={{ color: 'var(--danger-color)' }} title="Delete"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 4: ALBUMS */}
          {activeTab === 'albums' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontFamily: 'Outfit' }}>Albums Catalog</h3>
                <button className="btn btn-primary" onClick={() => handleOpenCreateModal('createAlbum')}>
                  <Plus size={16} />
                  Create Album
                </button>
              </div>

              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Cover</th>
                      <th>Title</th>
                      <th>Artist</th>
                      <th>Release Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {albumsList.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No albums available. Create an album to get started!
                        </td>
                      </tr>
                    ) : (
                      albumsList.map(alb => (
                        <tr key={alb.id}>
                          <td>
                            <img src={getMediaUrl(alb.coverImage, '')} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '600' }}>{alb.title}</td>
                          <td>{alb.artistName || 'Unknown'}</td>
                          <td>{alb.releaseDate || '-'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn-icon" onClick={() => handleOpenEditModal('editAlbum', alb)} title="Edit"><Edit size={16} /></button>
                              <button className="btn-icon" onClick={() => handleDeleteItem('album', alb.id)} style={{ color: 'var(--danger-color)' }} title="Delete"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 5: GENRES */}
          {activeTab === 'genres' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontFamily: 'Outfit' }}>Genre Categories</h3>
                <button className="btn btn-primary" onClick={() => handleOpenCreateModal('createGenre')}>
                  <Plus size={16} />
                  Create Genre
                </button>
              </div>

              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Name</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {genresList.length === 0 ? (
                      <tr>
                        <td colSpan="3" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No genres available. Create a genre to get started!
                        </td>
                      </tr>
                    ) : (
                      genresList.map(genre => (
                        <tr key={genre.id}>
                          <td>
                            <img src={getMediaUrl(genre.image, '')} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '700' }}>{genre.name}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn-icon" onClick={() => handleOpenEditModal('editGenre', genre)} title="Edit"><Edit size={16} /></button>
                              <button className="btn-icon" onClick={() => handleDeleteItem('genre', genre.id)} style={{ color: 'var(--danger-color)' }} title="Delete"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 6: USERS */}
          {activeTab === 'users' && (
            <div>
              <h3 style={{ fontSize: '18px', fontFamily: 'Outfit', marginBottom: '16px' }}>User Access Management</h3>
              
              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Avatar</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Access Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.length === 0 ? (
                      <tr>
                        <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No users registered yet.
                        </td>
                      </tr>
                    ) : (
                      usersList.map(item => (
                        <tr key={item.id}>
                          <td>
                            <img src={item.avatar} style={{ width: '36px', height: '36px', borderRadius: '50%' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '600' }}>{item.name}</td>
                          <td>{item.email}</td>
                          <td>
                            <span style={{ fontWeight: item.role === 'admin' ? '700' : 'normal' }}>
                              {item.role}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '10px',
                              fontSize: '11px',
                              fontWeight: '600',
                              backgroundColor: item.status === 'active' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                              color: item.status === 'active' ? 'var(--success-color)' : 'var(--danger-color)'
                            }}>
                              {item.status}
                            </span>
                          </td>
                          <td>{item.createdAt ? item.createdAt.split('T')[0] : '-'}</td>
                          <td>
                            {item.id === user.id ? (
                              <span style={{ fontStyle: 'italic', fontSize: '12px', color: 'var(--text-secondary)' }}>You (Self)</span>
                            ) : item.role === 'admin' ? (
                              <span style={{ fontStyle: 'italic', fontSize: '12px', color: 'var(--text-secondary)' }}>Protected Admin</span>
                            ) : (
                              <button
                                className="btn"
                                onClick={() => handleToggleUserStatus(item.id, item.status)}
                                style={{
                                  padding: '4px 12px',
                                  fontSize: '11px',
                                  borderRadius: '12px',
                                  border: '1px solid var(--border-color)',
                                  backgroundColor: item.status === 'suspended' ? 'var(--success-color)' : 'transparent',
                                  color: item.status === 'suspended' ? 'white' : 'var(--danger-color)',
                                  cursor: 'pointer',
                                  boxShadow: 'none'
                                }}
                              >
                                {item.status === 'suspended' ? 'Restore User' : 'Suspend Access'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 7: PLAYLISTS */}
          {activeTab === 'playlists' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontFamily: 'Outfit' }}>Playlist Registry</h3>
              </div>

              <div className="list-table-container">
                <table className="list-table">
                  <thead>
                    <tr>
                      <th>Cover</th>
                      <th>Title</th>
                      <th>Owner</th>
                      <th>Visibility</th>
                      <th>Featured</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {playlistsList.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>
                          No playlists created yet.
                        </td>
                      </tr>
                    ) : (
                      playlistsList.map(pl => (
                        <tr key={pl.id}>
                          <td>
                            <img src={getMediaUrl(pl.coverImage, '/uploads/images/default_playlist.png')} style={{ width: '40px', height: '40px', borderRadius: '6px', objectFit: 'cover' }} alt="" />
                          </td>
                          <td style={{ fontWeight: '600' }}>{pl.title}</td>
                          <td>{pl.ownerName || 'System Generated / Guest'}</td>
                          <td style={{ textTransform: 'capitalize' }}>{pl.visibility}</td>
                          <td>
                            <button
                              onClick={() => handleTogglePlaylistFeatured(pl.id, pl.isFeatured)}
                              style={{
                                padding: '4px 12px',
                                fontSize: '11px',
                                borderRadius: '12px',
                                border: '1px solid var(--border-color)',
                                backgroundColor: pl.isFeatured ? 'rgba(16,185,129,0.15)' : 'transparent',
                                color: pl.isFeatured ? 'var(--success-color)' : 'var(--text-secondary)',
                                cursor: 'pointer',
                                fontWeight: '600'
                              }}
                            >
                              {pl.isFeatured ? 'Featured Star ⭐' : 'Make Featured'}
                            </button>
                          </td>
                          <td>
                            <button className="btn-icon" onClick={() => handleDeleteItem('playlist', pl.id)} style={{ color: 'var(--danger-color)' }} title="Delete"><Trash2 size={16} /></button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Asset Forms Modal Overlay */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ fontFamily: 'Outfit' }}>
              {modalType.startsWith('create') ? 'Add New ' : 'Edit '} 
              {modalType.includes('Song') ? 'Song' : modalType.includes('Artist') ? 'Artist' : modalType.includes('Album') ? 'Album' : 'Genre'}
            </h2>
            
            {formError && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px', borderRadius: '6px', backgroundColor: 'rgba(239,68,68,0.15)', color: 'var(--danger-color)', fontSize: '13px' }}>
                <AlertTriangle size={16} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Common Name/Title field */}
              <div className="form-group">
                <label className="form-label">{modalType.includes('Song') || modalType.includes('Album') ? 'Title' : 'Name'}</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Synthwaves, Lofi Beats..."
                  required
                />
              </div>

              {/* Bio Field (Artist Only) */}
              {modalType.includes('Artist') && (
                <div className="form-group">
                  <label className="form-label">Biography</label>
                  <textarea 
                    className="form-input" 
                    value={formBio}
                    onChange={(e) => setFormBio(e.target.value)}
                    placeholder="Short details about the artist..."
                    rows="3"
                    style={{ resize: 'none' }}
                  />
                </div>
              )}

              {/* Release Date (Album Only) */}
              {modalType.includes('Album') && (
                <div className="form-group">
                  <label className="form-label">Release Date</label>
                  <input 
                    type="date" 
                    className="form-input" 
                    value={formReleaseDate}
                    onChange={(e) => setFormReleaseDate(e.target.value)}
                  />
                </div>
              )}

              {/* Artist Dropdown (Song / Album) */}
              {(modalType.includes('Song') || modalType.includes('Album')) && (
                <div className="form-group">
                  <label className="form-label">Artist</label>
                  <select 
                    className="form-input" 
                    value={formArtistId}
                    onChange={(e) => setFormArtistId(e.target.value)}
                  >
                    <option value="">Select Artist...</option>
                    {artistsList.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}

              {/* Album Dropdown (Song Only) */}
              {modalType.includes('Song') && (
                <div className="form-group">
                  <label className="form-label">Album (Optional)</label>
                  <select 
                    className="form-input" 
                    value={formAlbumId}
                    onChange={(e) => setFormAlbumId(e.target.value)}
                  >
                    <option value="">Single (No Album)</option>
                    {albumsList.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
                  </select>
                </div>
              )}

              {/* Genre Dropdown (Song Only) */}
              {modalType.includes('Song') && (
                <div className="form-group">
                  <label className="form-label">Genre</label>
                  <select 
                    className="form-input" 
                    value={formGenreId}
                    onChange={(e) => setFormGenreId(e.target.value)}
                  >
                    <option value="">Select Genre...</option>
                    {genresList.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              )}

              {/* Duration & Publish Status (Song Only) */}
              {modalType.includes('Song') && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div className="form-group">
                    <label className="form-label">Duration (Seconds)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={formDuration}
                      onChange={(e) => setFormDuration(e.target.value)}
                      min="0"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Publish Status</label>
                    <select 
                      className="form-input"
                      value={formIsPublished}
                      onChange={(e) => setFormIsPublished(parseInt(e.target.value))}
                    >
                      <option value={1}>Publish Immediately</option>
                      <option value={0}>Save as Draft (Private)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Verified Status (Artist Only) */}
              {modalType.includes('Artist') && (
                <div className="form-group">
                  <label className="form-label">Verification status</label>
                  <select 
                    className="form-input"
                    value={formIsVerified}
                    onChange={(e) => setFormIsVerified(parseInt(e.target.value))}
                  >
                    <option value={0}>Unverified</option>
                    <option value={1}>Verified Badge ✅</option>
                  </select>
                </div>
              )}

              {/* Audio File (Song Only) */}
              {modalType.includes('Song') && (
                <div className="form-group" style={{ border: '1px dashed var(--border-color)', borderRadius: '8px', padding: '12px' }}>
                  <label className="form-label" style={{ marginBottom: '4px' }}>Audio file (.mp3 / .wav)</label>
                  <input 
                    type="file" 
                    accept="audio/*"
                    onChange={(e) => setFileAudio(e.target.files[0])}
                    required={modalType === 'createSong'}
                    style={{ fontSize: '13px', color: 'var(--text-secondary)' }}
                  />
                </div>
              )}

              {/* Cover Artwork File (Song / Album) */}
              {(modalType.includes('Song') || modalType.includes('Album')) && (
                <div className="form-group" style={{ border: '1px dashed var(--border-color)', borderRadius: '8px', padding: '12px' }}>
                  <label className="form-label" style={{ marginBottom: '4px' }}>Cover Artwork</label>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setFileCover(e.target.files[0])}
                    style={{ fontSize: '13px', color: 'var(--text-secondary)' }}
                  />
                </div>
              )}

              {/* Image File (Artist / Genre) */}
              {(modalType.includes('Artist') || modalType.includes('Genre')) && (
                <div className="form-group" style={{ border: '1px dashed var(--border-color)', borderRadius: '8px', padding: '12px' }}>
                  <label className="form-label" style={{ marginBottom: '4px' }}>Display Image</label>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setFileImage(e.target.files[0])}
                    style={{ fontSize: '13px', color: 'var(--text-secondary)' }}
                  />
                </div>
              )}

              {/* Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
                  {formSubmitting ? 'Uploading...' : modalType.startsWith('create') ? 'Upload Asset' : 'Save Changes'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};
