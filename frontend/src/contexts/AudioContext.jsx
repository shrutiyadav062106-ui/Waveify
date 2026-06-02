import React, { createContext, useState, useEffect, useRef, useContext } from 'react';
import { useAuth } from './AuthContext';
import { safeStorage } from '../utils/storage';

const AudioContext = createContext();

export const useAudio = () => useContext(AudioContext);

const getYoutubeId = (song) => {
  if (!song) return null;
  // If the id is a valid YouTube ID (11 chars) and does not start with s_ or song_
  if (song.id && song.id.length === 11 && !song.id.startsWith('s_') && !song.id.startsWith('song_')) {
    return song.id;
  }
  // Check audioUrl
  if (song.audioUrl) {
    const parts = song.audioUrl.split('/');
    const lastPart = parts[parts.length - 1];
    if (lastPart && lastPart.length === 11 && !lastPart.startsWith('s_') && !lastPart.startsWith('song_')) {
      return lastPart;
    }
  }
  return null;
};

export const AudioProvider = ({ children }) => {
  const { token } = useAuth();
  
  const [currentSong, setCurrentSong] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(parseFloat(safeStorage.getItem('volume')) || 0.7);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('none'); // 'none' | 'all' | 'one'

  const audioRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const [isYtReady, setIsYtReady] = useState(false);
  const hasLoggedPlay = useRef(false);
  const isTransitioningRef = useRef(false);

  // Initialize YT Iframe API
  useEffect(() => {
    // Setup YT Player Script
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      
      window.onYouTubeIframeAPIReady = () => {
        initYtPlayer();
      };
    } else {
      initYtPlayer();
    }

    function initYtPlayer() {
      const targetDiv = document.getElementById('youtube-player-iframe');
      if (!targetDiv) {
        setTimeout(initYtPlayer, 100);
        return;
      }

      ytPlayerRef.current = new window.YT.Player('youtube-player-iframe', {
        height: '1',
        width: '1',
        videoId: '',
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          showinfo: 0,
          modestbranding: 1
        },
        events: {
          onReady: () => {
            console.log('YT Player successfully initialized');
            setIsYtReady(true);
            try {
              ytPlayerRef.current.setVolume(volume * 100);
            } catch (e) {}
          },
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              isTransitioningRef.current = false;
              setIsPlaying(true);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              if (!isTransitioningRef.current) {
                setIsPlaying(false);
              }
            } else if (event.data === window.YT.PlayerState.ENDED) {
              isTransitioningRef.current = false;
              handleSongEnded();
            }
          },
          onError: (e) => {
            console.error('YouTube Player encountered an error:', e.data);
            nextSong(); // Skip to next song on error
          }
        }
      });
    }
  }, []);

  // Initialize standard HTML5 Audio element fallback
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.volume = volume;

    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      const isYt = getYoutubeId(currentSong);
      if (!isYt) {
        setCurrentTime(audio.currentTime);
        if (audio.currentTime > 3 && !hasLoggedPlay.current && currentSong) {
          hasLoggedPlay.current = true;
          logStreamToBackend(currentSong.id);
        }
      }
    };

    const handleLoadedMetadata = () => {
      const isYt = getYoutubeId(currentSong);
      if (!isYt) {
        setDuration(audio.duration || currentSong?.duration || 0);
      }
    };

    const handleEnded = () => {
      const isYt = getYoutubeId(currentSong);
      if (!isYt) {
        handleSongEnded();
      }
    };

    const handleError = (e) => {
      const isYt = getYoutubeId(currentSong);
      if (!isYt) {
        console.error('HTML5 audio playback error:', e);
        nextSong();
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.pause();
    };
  }, [currentSong]);

  // Interval for updating progress of active YouTube Player
  useEffect(() => {
    let timer = null;
    const videoId = getYoutubeId(currentSong);
    
    if (isPlaying && videoId && ytPlayerRef.current && isYtReady) {
      timer = setInterval(() => {
        try {
          const time = ytPlayerRef.current.getCurrentTime();
          const dur = ytPlayerRef.current.getDuration();
          setCurrentTime(time);
          if (dur > 0) {
            setDuration(dur);
          }
          
          if (time > 3 && !hasLoggedPlay.current) {
            hasLoggedPlay.current = true;
            logStreamToBackend(currentSong.id);
          }
        } catch (e) {}
      }, 500);
    }
    
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, currentSong, isYtReady]);

  // Sync volume state to audio elements
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (ytPlayerRef.current && isYtReady) {
      try {
        ytPlayerRef.current.setVolume(volume * 100);
      } catch (e) {}
    }
    safeStorage.setItem('volume', volume);
  }, [volume, isYtReady]);

  // Handle song loading when currentSong changes
  useEffect(() => {
    if (!currentSong) return;

    const videoId = getYoutubeId(currentSong);
    hasLoggedPlay.current = false;
    setCurrentTime(0);
    setDuration(currentSong.duration || 0);

    if (videoId && ytPlayerRef.current && isYtReady) {
      console.log('Loading YT Track:', videoId);
      isTransitioningRef.current = true;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      try {
        ytPlayerRef.current.loadVideoById({
          videoId: videoId,
          startSeconds: 0
        });
        ytPlayerRef.current.playVideo();
      } catch (err) {
        console.error('Error playing track on YouTube Player:', err);
        isTransitioningRef.current = false;
      }
    } else if (audioRef.current) {
      if (ytPlayerRef.current && isYtReady) {
        try {
          ytPlayerRef.current.stopVideo();
        } catch (e) {}
      }
      
      let url = currentSong.audioUrl;
      if (url.startsWith('/')) {
        url = `http://localhost:5000${url}`;
      }
      audioRef.current.src = url;
      audioRef.current.load();
      
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      }
    }
  }, [currentSong, isYtReady]);

  // Handle Play/Pause toggling
  useEffect(() => {
    if (!currentSong) return;
    
    const videoId = getYoutubeId(currentSong);
    if (videoId && ytPlayerRef.current && isYtReady) {
      try {
        if (isPlaying) {
          ytPlayerRef.current.playVideo();
        } else {
          ytPlayerRef.current.pauseVideo();
        }
      } catch (err) {
        console.error('Error toggling play/pause on YT Player:', err);
      }
    } else if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  const logStreamToBackend = async (songId) => {
    try {
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      await fetch(`http://localhost:5000/api/songs/${songId}/play`, {
        method: 'POST',
        headers
      });
    } catch (err) {
      console.error('Failed to log play count:', err);
    }
  };

  const handleSongEnded = () => {
    if (repeat === 'one') {
      seekTo(0);
      setIsPlaying(true);
      const videoId = getYoutubeId(currentSong);
      if (videoId && ytPlayerRef.current && isYtReady) {
        try {
          ytPlayerRef.current.playVideo();
        } catch (e) {}
      } else if (audioRef.current) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      }
    } else {
      nextSong();
    }
  };

  const playSong = (song, newQueue = []) => {
    if (newQueue.length > 0) {
      setQueue(newQueue);
      const index = newQueue.findIndex(s => s.id === song.id);
      setCurrentIndex(index >= 0 ? index : 0);
    } else {
      const index = queue.findIndex(s => s.id === song.id);
      if (index >= 0) {
        setCurrentIndex(index);
      } else {
        const updatedQueue = [...queue, song];
        setQueue(updatedQueue);
        setCurrentIndex(updatedQueue.length - 1);
      }
    }
    
    setCurrentSong(song);
    setIsPlaying(true);
  };

  const togglePlay = () => {
    if (!currentSong && queue.length > 0) {
      playSong(queue[0]);
    } else if (currentSong) {
      setIsPlaying(prev => !prev);
    }
  };

  const nextSong = () => {
    if (queue.length === 0) return;

    let nextIndex = currentIndex + 1;

    if (shuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else if (nextIndex >= queue.length) {
      if (repeat === 'all') {
        nextIndex = 0;
      } else {
        setIsPlaying(false);
        return;
      }
    }

    setCurrentIndex(nextIndex);
    setCurrentSong(queue[nextIndex]);
    setIsPlaying(true);
  };

  const prevSong = () => {
    if (currentTime > 3) {
      seekTo(0);
      return;
    }

    if (queue.length === 0) return;

    let prevIndex = currentIndex - 1;

    if (shuffle) {
      prevIndex = Math.floor(Math.random() * queue.length);
    } else if (prevIndex < 0) {
      if (repeat === 'all') {
        prevIndex = queue.length - 1;
      } else {
        prevIndex = 0;
      }
    }

    setCurrentIndex(prevIndex);
    setCurrentSong(queue[prevIndex]);
    setIsPlaying(true);
  };

  const seekTo = (seconds) => {
    const videoId = getYoutubeId(currentSong);
    if (videoId && ytPlayerRef.current && isYtReady) {
      try {
        ytPlayerRef.current.seekTo(seconds, true);
        setCurrentTime(seconds);
      } catch (e) {
        console.warn('Seek failed on YT player:', e.message);
      }
    } else if (audioRef.current) {
      try {
        audioRef.current.currentTime = seconds;
        setCurrentTime(seconds);
      } catch (e) {
        console.warn('Seek failed on audio element:', e.message);
      }
    }
  };

  const toggleShuffle = () => {
    setShuffle(prev => !prev);
  };

  const toggleRepeat = () => {
    setRepeat(prev => {
      if (prev === 'none') return 'all';
      if (prev === 'all') return 'one';
      return 'none';
    });
  };

  const addToQueue = (song) => {
    if (queue.some(s => s.id === song.id)) return;
    setQueue(prev => [...prev, song]);
  };

  const removeFromQueue = (songId) => {
    const updatedQueue = queue.filter(s => s.id !== songId);
    setQueue(updatedQueue);
    
    if (currentSong?.id === songId) {
      if (updatedQueue.length > 0) {
        const nextIdx = Math.min(currentIndex, updatedQueue.length - 1);
        setCurrentIndex(nextIdx);
        setCurrentSong(updatedQueue[nextIdx]);
      } else {
        setCurrentSong(null);
        setIsPlaying(false);
        setCurrentIndex(-1);
      }
    } else {
      const newIdx = updatedQueue.findIndex(s => s.id === currentSong?.id);
      setCurrentIndex(newIdx);
    }
  };

  const clearQueue = () => {
    setQueue([]);
    setCurrentSong(null);
    setIsPlaying(false);
    setCurrentIndex(-1);
  };

  const value = {
    currentSong,
    isPlaying,
    queue,
    currentIndex,
    currentTime,
    duration,
    volume,
    shuffle,
    repeat,
    playSong,
    togglePlay,
    nextSong,
    prevSong,
    setVolume,
    seekTo,
    toggleShuffle,
    toggleRepeat,
    addToQueue,
    removeFromQueue,
    clearQueue
  };

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
};
