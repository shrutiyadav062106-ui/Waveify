import React, { createContext, useState, useEffect, useContext } from 'react';
import { useAuth } from './AuthContext';

const LibraryContext = createContext();

export const useLibrary = () => useContext(LibraryContext);

export const LibraryProvider = ({ children }) => {
  const { token, user } = useAuth();
  
  const [likedSongs, setLikedSongs] = useState([]);
  const [followedArtists, setFollowedArtists] = useState([]);
  const [userPlaylists, setUserPlaylists] = useState([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadLibrary = async () => {
    if (!token) {
      setLikedSongs([]);
      setFollowedArtists([]);
      setUserPlaylists([]);
      setRecentlyPlayed([]);
      setError('');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/users/library', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setLikedSongs(data.likedSongs || []);
        setFollowedArtists(data.followedArtists || []);
        setUserPlaylists(data.playlists || []);
        setRecentlyPlayed(data.recentlyPlayed || []);
      } else {
        throw new Error('Failed to retrieve user library assets.');
      }
    } catch (err) {
      console.error('Failed to load user library:', err);
      setError(err.message || 'Connection to API server failed.');
    } finally {
      setLoading(false);
    }
  };

  // Auto load library on sign in
  useEffect(() => {
    loadLibrary();
  }, [token, user]);

  const toggleLike = async (song) => {
    if (!token) return { success: false, error: 'Sign in to like songs' };

    try {
      const response = await fetch(`http://localhost:5000/api/songs/${song.id}/like`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.liked) {
          // Add to liked songs list
          const updatedSong = { ...song, isLiked: 1, likesCount: data.likesCount };
          setLikedSongs(prev => [updatedSong, ...prev]);
        } else {
          // Remove from liked songs list
          setLikedSongs(prev => prev.filter(s => s.id !== song.id));
        }
        
        return { success: true, liked: data.liked };
      }
      return { success: false };
    } catch (err) {
      console.error('Toggle like error:', err);
      return { success: false, error: err.message };
    }
  };

  const toggleFollow = async (artist) => {
    if (!token) return { success: false, error: 'Sign in to follow artists' };

    try {
      const response = await fetch(`http://localhost:5000/api/artists/${artist.id}/follow`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.followed) {
          const updatedArtist = { ...artist, isFollowing: 1, followersCount: data.followersCount };
          setFollowedArtists(prev => [updatedArtist, ...prev]);
        } else {
          setFollowedArtists(prev => prev.filter(a => a.id !== artist.id));
        }

        return { success: true, followed: data.followed };
      }
      return { success: false };
    } catch (err) {
      console.error('Toggle follow error:', err);
      return { success: false, error: err.message };
    }
  };

  const createPlaylist = async (title, description, visibility, coverFile) => {
    if (!token) return { success: false, error: 'Sign in required' };

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description || '');
      formData.append('visibility', visibility || 'public');
      if (coverFile) {
        formData.append('coverImage', coverFile);
      }

      const response = await fetch('http://localhost:5000/api/playlists', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setUserPlaylists(prev => [data, ...prev]);
        return { success: true, playlist: data };
      }
      const errData = await response.json();
      return { success: false, error: errData.error || 'Failed to create playlist' };
    } catch (err) {
      console.error('Create playlist error:', err);
      return { success: false, error: err.message };
    }
  };

  const deletePlaylist = async (playlistId) => {
    if (!token) return { success: false };

    try {
      const response = await fetch(`http://localhost:5000/api/playlists/${playlistId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setUserPlaylists(prev => prev.filter(p => p.id !== playlistId));
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      console.error('Delete playlist error:', err);
      return { success: false };
    }
  };

  const addSongToPlaylist = async (playlistId, songId) => {
    if (!token) return { success: false };

    try {
      const response = await fetch(`http://localhost:5000/api/playlists/${playlistId}/songs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ songId })
      });

      if (response.ok) {
        return { success: true };
      }
      const data = await response.json();
      return { success: false, error: data.error };
    } catch (err) {
      console.error('Add song to playlist error:', err);
      return { success: false, error: err.message };
    }
  };

  const removeSongFromPlaylist = async (playlistId, songId) => {
    if (!token) return { success: false };

    try {
      const response = await fetch(`http://localhost:5000/api/playlists/${playlistId}/songs/${songId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        return { success: true };
      }
      return { success: false };
    } catch (err) {
      console.error('Remove song from playlist error:', err);
      return { success: false };
    }
  };

  const value = {
    likedSongs,
    followedArtists,
    userPlaylists,
    recentlyPlayed,
    loading,
    error,
    loadLibrary,
    toggleLike,
    toggleFollow,
    createPlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist
  };

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
};
