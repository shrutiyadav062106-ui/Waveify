import React, { useState } from 'react';
import { Play, Pause, SkipForward, SkipBack, Shuffle, Repeat, Volume2, VolumeX, Maximize2, Minimize2, ListMusic, Heart } from 'lucide-react';
import { useAudio } from '../contexts/AudioContext';
import { useLibrary } from '../contexts/LibraryContext';
import { useAuth } from '../contexts/AuthContext';

// Helper to format time (e.g. 182 -> "3:02")
const formatTime = (seconds) => {
  if (isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export const Player = () => {
  const { user } = useAuth();
  const { 
    currentSong, 
    isPlaying, 
    currentTime, 
    duration, 
    volume, 
    shuffle, 
    repeat, 
    togglePlay, 
    nextSong, 
    prevSong, 
    setVolume, 
    seekTo, 
    toggleShuffle, 
    toggleRepeat,
    queue,
    currentIndex
  } = useAudio();

  const { likedSongs, toggleLike } = useLibrary();

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [prevVolume, setPrevVolume] = useState(0.7);

  if (!currentSong) {
    return (
      <div className="player-container" style={{ justifyContent: 'center', height: '90px' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontStyle: 'italic' }}>
          Select a song or playlist to start playing music 🎵
        </p>
      </div>
    );
  }

  const isLiked = likedSongs.some(s => s.id === currentSong.id);

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    await toggleLike(currentSong);
  };

  const handleVolumeMute = () => {
    if (volume > 0) {
      setPrevVolume(volume);
      setVolume(0);
    } else {
      setVolume(prevVolume);
    }
  };

  const handleSeekChange = (e) => {
    const value = parseFloat(e.target.value);
    seekTo(value);
  };

  const handleVolumeChange = (e) => {
    const value = parseFloat(e.target.value);
    setVolume(value);
  };

  // Convert cover image relative paths
  let imageUrl = currentSong.coverImage || '/uploads/images/default_cover.png';
  if (imageUrl.startsWith('/uploads')) {
    imageUrl = `http://localhost:5000${imageUrl}`;
  }

  // Get current repeat mode description
  const getRepeatTitle = () => {
    if (repeat === 'all') return 'Repeat All';
    if (repeat === 'one') return 'Repeat One';
    return 'Repeat Off';
  };

  return (
    <>
      <div className="player-container" style={{ height: '90px' }}>
        {/* Left: Song Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', width: '30%', minWidth: '180px' }} onClick={() => setIsFullScreen(true)}>
          <div style={{ width: '56px', height: '56px', borderRadius: '6px', overflow: 'hidden', cursor: 'pointer', flexShrink: 0 }}>
            <img src={imageUrl} alt={currentSong.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', cursor: 'pointer', overflow: 'hidden' }}>
            <span style={{ fontWeight: '600', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentSong.title}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentSong.artistName || 'Unknown Artist'}
            </span>
          </div>
          {user && (
            <button 
              className="btn-icon" 
              onClick={handleLikeClick} 
              style={{ color: isLiked ? 'var(--accent-color)' : 'var(--text-secondary)' }}
              title={isLiked ? 'Unlike song' : 'Like song'}
            >
              <Heart size={18} fill={isLiked ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        {/* Center: Controls & Seek */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '40%', maxWidth: '500px' }}>
          {/* Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <button 
              className={`btn-icon ${shuffle ? 'active' : ''}`} 
              onClick={toggleShuffle} 
              title="Shuffle queue"
            >
              <Shuffle size={16} />
            </button>
            <button className="btn-icon" onClick={prevSong} title="Previous song">
              <SkipBack size={18} />
            </button>
            <button 
              onClick={togglePlay} 
              style={{
                background: 'var(--text-primary)',
                color: 'var(--bg-primary)',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                cursor: 'pointer',
                transition: 'transform 0.1s'
              }}
              onMouseDown={(e) => e.target.style.transform = 'scale(0.95)'}
              onMouseUp={(e) => e.target.style.transform = 'scale(1)'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" style={{ marginLeft: '2px' }} />}
            </button>
            <button className="btn-icon" onClick={nextSong} title="Next song">
              <SkipForward size={18} />
            </button>
            <button 
              className={`btn-icon ${repeat !== 'none' ? 'active' : ''}`} 
              onClick={toggleRepeat} 
              title={getRepeatTitle()}
            >
              <Repeat size={16} />
              {repeat === 'one' && <span style={{ fontSize: '7px', fontWeight: '900', position: 'absolute', transform: 'translateY(-1px)' }}>1</span>}
            </button>
          </div>

          {/* Seek Bar */}
          <div className="progress-bar-container">
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', minWidth: '30px', textAlign: 'right' }}>
              {formatTime(currentTime)}
            </span>
            <input 
              type="range"
              min={0}
              max={duration || 0}
              value={currentTime}
              onChange={handleSeekChange}
              style={{
                flexGrow: 1,
                height: '4px',
                cursor: 'pointer',
                accentColor: 'var(--accent-color)',
                outline: 'none',
                background: 'var(--border-color)'
              }}
            />
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', minWidth: '30px' }}>
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right: Options */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'flex-end', width: '30%', minWidth: '180px' }}>
          <button 
            className={`btn-icon ${showQueueModal ? 'active' : ''}`} 
            onClick={() => setShowQueueModal(!showQueueModal)} 
            title="Queue"
          >
            <ListMusic size={18} />
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button className="btn-icon" onClick={handleVolumeMute} title="Volume">
              {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input 
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={handleVolumeChange}
              style={{
                width: '80px',
                height: '4px',
                cursor: 'pointer',
                accentColor: 'var(--accent-color)'
              }}
            />
          </div>

          <button className="btn-icon" onClick={() => setIsFullScreen(true)} title="Full Screen">
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      {/* Queue Modal Popup */}
      {showQueueModal && (
        <div className="modal-overlay" onClick={() => setShowQueueModal(false)} style={{ background: 'transparent' }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{
            position: 'absolute',
            bottom: '100px',
            right: '24px',
            width: '320px',
            maxHeight: '380px',
            overflowY: 'auto',
            padding: '20px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)'
          }}>
            <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', marginBottom: '12px' }}>Now Playing Queue</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {queue.map((song, index) => (
                <div key={`${song.id}_${index}`} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px',
                  borderRadius: '6px',
                  backgroundColor: index === currentIndex ? 'var(--bg-tertiary)' : 'transparent',
                  border: index === currentIndex ? '1px solid var(--border-color)' : 'none'
                }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', width: '15px' }}>{index + 1}</span>
                  <div style={{ flexGrow: 1, overflow: 'hidden' }}>
                    <div style={{ fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: index === currentIndex ? 'var(--accent-color)' : 'var(--text-primary)' }}>
                      {song.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {song.artistName || 'Unknown'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Music Player */}
      {isFullScreen && (
        <div className="modal-overlay" style={{ background: 'var(--bg-primary)', zIndex: 500 }}>
          <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '40px',
            maxWidth: '500px',
            position: 'relative'
          }}>
            {/* Header / Collapse button */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>
                Streaming from Melodify
              </span>
              <button className="btn-icon" onClick={() => setIsFullScreen(false)} style={{ background: 'var(--bg-tertiary)' }}>
                <Minimize2 size={20} />
              </button>
            </div>

            {/* Huge Artwork */}
            <div style={{ width: '100%', aspectRatio: '1', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 16px 40px rgba(0,0,0,0.6)', margin: '40px 0' }}>
              <img src={imageUrl} alt={currentSong.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>

            {/* Song Details */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflow: 'hidden' }}>
                <h1 style={{ fontSize: '26px', fontFamily: 'Outfit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentSong.title}
                </h1>
                <span style={{ fontSize: '16px', color: 'var(--text-secondary)' }}>
                  {currentSong.artistName || 'Unknown Artist'}
                </span>
              </div>
              {user && (
                <button 
                  className="btn-icon" 
                  onClick={handleLikeClick} 
                  style={{ color: isLiked ? 'var(--accent-color)' : 'var(--text-secondary)', padding: '12px', background: 'var(--bg-tertiary)' }}
                >
                  <Heart size={24} fill={isLiked ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>

            {/* Audio Progress / Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Seek Bar */}
              <div className="progress-bar-container">
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{formatTime(currentTime)}</span>
                <input 
                  type="range"
                  min={0}
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleSeekChange}
                  style={{ flexGrow: 1, height: '6px', cursor: 'pointer', accentColor: 'var(--accent-color)' }}
                />
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{formatTime(duration)}</span>
              </div>

              {/* Main Controls */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px' }}>
                <button className={`btn-icon ${shuffle ? 'active' : ''}`} onClick={toggleShuffle} style={{ padding: '12px' }}>
                  <Shuffle size={20} />
                </button>
                <button className="btn-icon" onClick={prevSong} style={{ padding: '12px' }}>
                  <SkipBack size={24} />
                </button>
                <button 
                  onClick={togglePlay} 
                  style={{
                    background: 'var(--accent-gradient)',
                    color: 'white',
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 6px 20px rgba(139, 92, 246, 0.4)'
                  }}
                >
                  {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" style={{ marginLeft: '4px' }} />}
                </button>
                <button className="btn-icon" onClick={nextSong} style={{ padding: '12px' }}>
                  <SkipForward size={24} />
                </button>
                <button className={`btn-icon ${repeat !== 'none' ? 'active' : ''}`} onClick={toggleRepeat} style={{ padding: '12px' }}>
                  <Repeat size={20} />
                </button>
              </div>

              {/* Volume Slider in Full Screen */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '80%', margin: '0 auto', padding: '10px 0' }}>
                <button className="btn-icon" onClick={handleVolumeMute}>
                  {volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <input 
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={volume}
                  onChange={handleVolumeChange}
                  style={{ flexGrow: 1, height: '4px', cursor: 'pointer', accentColor: 'var(--accent-color)' }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
