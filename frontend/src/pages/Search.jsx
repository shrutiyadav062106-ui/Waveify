import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, X, Clock, Play, Heart, Award } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';
import { ListSkeleton } from '../components/SkeletonLoader';
import { safeStorage } from '../utils/storage';

export const Search = () => {
  const { playSong } = useAudio();
  const { likedSongs, toggleLike } = useLibrary();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'songs' | 'artists' | 'albums' | 'playlists'
  
  const [songsResults, setSongsResults] = useState([]);
  const [artistsResults, setArtistsResults] = useState([]);
  const [albumsResults, setAlbumsResults] = useState([]);
  const [playlistsResults, setPlaylistsResults] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchHistory, setSearchHistory] = useState(() => {
    try {
      const history = safeStorage.getItem('searchHistory');
      return history ? JSON.parse(history) : [];
    } catch (e) {
      return [];
    }
  });

  const performSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setSongsResults([]);
      setArtistsResults([]);
      setAlbumsResults([]);
      setPlaylistsResults([]);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // Fetch matching songs
      const songsRes = await fetch(`http://localhost:5000/api/songs?search=${encodeURIComponent(searchTerm)}`);
      if (!songsRes.ok) throw new Error('Failed to retrieve matching songs.');
      const songsData = await songsRes.json();
      setSongsResults(songsData);

      // Fetch matching artists
      const artistsAllRes = await fetch('http://localhost:5000/api/artists');
      if (!artistsAllRes.ok) throw new Error('Failed to retrieve artists catalog.');
      const artistsAll = await artistsAllRes.json();
      const filteredArtists = artistsAll.filter(a => a.name.toLowerCase().includes(searchTerm.toLowerCase()));
      setArtistsResults(filteredArtists);

      // Fetch matching albums
      const albumsAllRes = await fetch('http://localhost:5000/api/albums');
      if (!albumsAllRes.ok) throw new Error('Failed to retrieve albums catalog.');
      const albumsAll = await albumsAllRes.json();
      const filteredAlbums = albumsAll.filter(a => a.title.toLowerCase().includes(searchTerm.toLowerCase()));
      setAlbumsResults(filteredAlbums);

      // Fetch matching playlists
      const playlistsAllRes = await fetch('http://localhost:5000/api/playlists');
      if (!playlistsAllRes.ok) throw new Error('Failed to retrieve playlists catalog.');
      const playlistsAll = await playlistsAllRes.json();
      const filteredPlaylists = playlistsAll.filter(a => a.title.toLowerCase().includes(searchTerm.toLowerCase()));
      setPlaylistsResults(filteredPlaylists);

    } catch (err) {
      console.error('Search query execution failed:', err);
      setError(err.message || 'Connection to API server failed.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger search on query change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      performSearch(query);
    }, 300); // 300ms debounce

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const saveToHistory = (searchTerm) => {
    if (!searchTerm.trim()) return;
    const term = searchTerm.trim();
    
    setSearchHistory(prev => {
      const filtered = prev.filter(item => item.toLowerCase() !== term.toLowerCase());
      const updated = [term, ...filtered].slice(0, 10); // Keep last 10
      safeStorage.setItem('searchHistory', JSON.stringify(updated));
      return updated;
    });
  };

  const handleRemoveHistory = (e, indexToRemove) => {
    e.stopPropagation();
    setSearchHistory(prev => {
      const updated = prev.filter((_, idx) => idx !== indexToRemove);
      safeStorage.setItem('searchHistory', JSON.stringify(updated));
      return updated;
    });
  };

  const handleClearAllHistory = () => {
    setSearchHistory([]);
    safeStorage.removeItem('searchHistory');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && query.trim()) {
      saveToHistory(query);
    }
  };

  const handleHistoryItemClick = (term) => {
    setQuery(term);
    saveToHistory(term);
  };

  const getMediaUrl = (path, fallback) => {
    if (!path) return fallback;
    return path.startsWith('/uploads') ? `http://localhost:5000${path}` : path;
  };

  const hasResults = songsResults.length > 0 || artistsResults.length > 0 || albumsResults.length > 0 || playlistsResults.length > 0;

  return (
    <div className="main-content">
      {/* Search Input Box */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '500px' }}>
        <SearchIcon 
          size={20} 
          style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} 
        />
        <input 
          type="text" 
          className="form-input" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="What do you want to listen to?"
          style={{
            width: '100%',
            paddingLeft: '48px',
            paddingRight: '48px',
            borderRadius: '24px',
            fontSize: '16px',
            height: '48px'
          }}
        />
        {query && (
          <button 
            onClick={() => setQuery('')}
            className="btn-icon"
            style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', padding: '6px' }}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Tabs */}
      {query.trim() && (
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
          {['all', 'songs', 'artists', 'albums', 'playlists'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="btn"
              style={{
                textTransform: 'capitalize',
                padding: '6px 16px',
                borderRadius: '16px',
                fontSize: '13px',
                backgroundColor: activeTab === tab ? 'var(--accent-color)' : 'var(--bg-tertiary)',
                color: activeTab === tab ? 'white' : 'var(--text-primary)',
                boxShadow: 'none'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {/* Search Results Display */}
      {error ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', textAlign: 'center', backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '12px', marginTop: '20px', gap: '12px' }}>
          <h3 style={{ fontFamily: 'Outfit' }}>Search Connection Error</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '400px' }}>
            {error}
          </p>
          <button className="btn btn-primary" onClick={() => performSearch(query)}>
            Retry Search
          </button>
        </div>
      ) : loading ? (
        <ListSkeleton count={4} />
      ) : query.trim() ? (
        !hasResults ? (
          <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No results found for "{query}". Try double-checking your spelling.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {/* Songs Results */}
            {(activeTab === 'all' || activeTab === 'songs') && songsResults.length > 0 && (
              <section>
                <h2 style={{ fontSize: '18px', marginBottom: '12px', fontFamily: 'Outfit' }}>Songs</h2>
                <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid var(--border-color)', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--card-bg)' }}>
                  {songsResults.map((song, idx) => {
                    const liked = likedSongs.some(s => s.id === song.id);
                    return (
                      <div 
                        key={song.id} 
                        style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '10px 16px', borderBottom: idx < songsResults.length - 1 ? '1px solid var(--border-color)' : 'none', cursor: 'pointer' }}
                        onClick={() => playSong(song, songsResults)}
                      >
                        <div className="card-img-wrapper" style={{ width: '40px', height: '40px', borderRadius: '4px', flexShrink: 0 }}>
                          <img 
                            src={getMediaUrl(song.coverImage, '/uploads/images/default_cover.png')} 
                            onError={(e) => { e.target.src = '/uploads/images/default_cover.png'; }}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            alt="" 
                          />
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

            {/* Artists Results */}
            {(activeTab === 'all' || activeTab === 'artists') && artistsResults.length > 0 && (
              <section>
                <h2 style={{ fontSize: '18px', marginBottom: '12px', fontFamily: 'Outfit' }}>Artists</h2>
                <div className="cards-grid">
                  {artistsResults.map(art => (
                    <div key={art.id} className="card card-artist" onClick={() => navigate(`/artist/${art.id}`)}>
                      <div className="card-img-wrapper">
                        <img 
                          className="card-img" 
                          src={getMediaUrl(art.image, '/uploads/images/default_artist.png')} 
                          onError={(e) => { e.target.src = '/uploads/images/default_artist.png'; }}
                          alt="" 
                        />
                      </div>
                      <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {art.name}
                        {art.isVerified === 1 && <Award size={14} color="var(--accent-color)" fill="currentColor" />}
                      </h3>
                      <span className="card-subtitle">{art.followersCount} followers</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Albums Results */}
            {(activeTab === 'all' || activeTab === 'albums') && albumsResults.length > 0 && (
              <section>
                <h2 style={{ fontSize: '18px', marginBottom: '12px', fontFamily: 'Outfit' }}>Albums</h2>
                <div className="cards-grid">
                  {albumsResults.map(alb => (
                    <div key={alb.id} className="card" onClick={() => navigate(`/album/${alb.id}`)}>
                      <div className="card-img-wrapper">
                        <img 
                          className="card-img" 
                          src={getMediaUrl(alb.coverImage, '/uploads/images/default_cover.png')} 
                          onError={(e) => { e.target.src = '/uploads/images/default_cover.png'; }}
                          alt="" 
                        />
                      </div>
                      <h3 className="card-title">{alb.title}</h3>
                      <span className="card-subtitle">Album</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Playlists Results */}
            {(activeTab === 'all' || activeTab === 'playlists') && playlistsResults.length > 0 && (
              <section>
                <h2 style={{ fontSize: '18px', marginBottom: '12px', fontFamily: 'Outfit' }}>Playlists</h2>
                <div className="cards-grid">
                  {playlistsResults.map(pl => (
                    <div key={pl.id} className="card" onClick={() => navigate(`/playlist/${pl.id}`)}>
                      <div className="card-img-wrapper">
                        <img 
                          className="card-img" 
                          src={getMediaUrl(pl.coverImage, '/uploads/images/default_playlist.png')} 
                          onError={(e) => { e.target.src = '/uploads/images/default_playlist.png'; }}
                          alt="" 
                        />
                      </div>
                      <h3 className="card-title">{pl.title}</h3>
                      <span className="card-subtitle">{pl.description || 'Public playlist'}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      ) : (
        /* Search History View */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {searchHistory.length > 0 && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h2 style={{ fontSize: '16px', fontWeight: '700', fontFamily: 'Outfit' }}>Recent Searches</h2>
                <button 
                  onClick={handleClearAllHistory}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                >
                  Clear All
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {searchHistory.map((term, idx) => (
                  <div 
                    key={term + idx}
                    onClick={() => handleHistoryItemClick(term)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      backgroundColor: 'var(--card-bg)',
                      border: '1px solid var(--border-color)',
                      transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--card-hover)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--card-bg)'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <Clock size={16} color="var(--text-secondary)" />
                      <span style={{ fontSize: '14px', fontWeight: '500' }}>{term}</span>
                    </div>
                    <button 
                      className="btn-icon" 
                      onClick={(e) => handleRemoveHistory(e, idx)}
                      style={{ padding: '4px' }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Simple search instructions banner */}
          <div style={{ 
            padding: '32px', 
            borderRadius: '12px', 
            backgroundColor: 'var(--card-bg)', 
            border: '1px solid var(--border-color)', 
            textAlign: 'center',
            marginTop: '20px'
          }}>
            <h3 style={{ marginBottom: '8px', fontFamily: 'Outfit' }}>Explore songs, albums, and playlists</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
              Type artist names, track titles, genres, or albums to instantly preview, play, or save songs.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
