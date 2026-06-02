import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Bell, Sun, Moon, LogOut, ShieldCheck, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { GoogleLogin } from '@react-oauth/google';
import { safeStorage } from '../utils/storage';

export const Topbar = () => {
  const { 
    user, 
    theme, 
    toggleTheme, 
    loginWithGoogle, 
    loginSimulated, 
    logout 
  } = useAuth();
  
  const navigate = useNavigate();

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showSimLoginModal, setShowSimLoginModal] = useState(false);
  const [customEmail, setCustomEmail] = useState('');
  const [customName, setCustomName] = useState('');
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const userDropdownRef = useRef();
  const notifDropdownRef = useRef();

  // Close dropdowns on outside clicks
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(e.target)) {
        setShowNotifDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const response = await fetch('http://localhost:5000/api/users/notifications', {
        headers: {
          'Authorization': `Bearer ${safeStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
        setUnreadCount(data.filter(n => n.read === 0).length);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Poll notifications every 30s if logged in
    let interval;
    if (user) {
      interval = setInterval(fetchNotifications, 30000);
    }
    return () => clearInterval(interval);
  }, [user]);

  const handleMarkNotificationsRead = async () => {
    if (unreadCount === 0) return;
    try {
      const response = await fetch('http://localhost:5000/api/users/notifications/read', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${safeStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: 1 })));
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Failed to mark notifications read:', err);
    }
  };

  const handleSimulatedSubmit = async (e) => {
    e.preventDefault();
    if (!customEmail) return;

    try {
      const name = customName || customEmail.split('@')[0];
      await loginSimulated(customEmail, name);
      setShowSimLoginModal(false);
      setCustomEmail('');
      setCustomName('');
    } catch (err) {
      alert(err.message || 'Simulated login failed.');
    }
  };

  const handleQuickLogin = async (email, name) => {
    try {
      await loginSimulated(email, name);
      setShowSimLoginModal(false);
    } catch (err) {
      alert(err.message || 'Simulated login failed.');
    }
  };

  // Google OAuth Success Handler
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      await loginWithGoogle(credentialResponse.credential);
    } catch (err) {
      alert('Google Auth failed. Falling back to Simulation Mode.');
      setShowSimLoginModal(true);
    }
  };

  const hasGoogleClientId = !!import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="btn-icon" onClick={() => navigate(-1)} title="Go back">
          <ChevronLeft size={20} />
        </button>
        <button className="btn-icon" onClick={() => navigate(1)} title="Go forward">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="topbar-right">
        {/* Theme Toggle */}
        <button className="btn-icon" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {user ? (
          <>
            {/* Notifications Bell */}
            <div className="badge-container" ref={notifDropdownRef}>
              <button 
                className={`btn-icon ${showNotifDropdown ? 'active' : ''}`} 
                onClick={() => {
                  setShowNotifDropdown(!showNotifDropdown);
                  if (!showNotifDropdown) handleMarkNotificationsRead();
                }}
                title="Notifications"
              >
                <Bell size={20} />
                {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
              </button>

              {showNotifDropdown && (
                <div style={{
                  position: 'absolute',
                  top: '40px',
                  right: '0',
                  width: '320px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  boxShadow: '0 8px 24px var(--shadow-color)',
                  padding: '16px',
                  zIndex: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    <span style={{ fontWeight: '700', fontSize: '15px' }}>Notifications</span>
                    {unreadCount > 0 && (
                      <span style={{ fontSize: '11px', color: 'var(--accent-color)', fontWeight: '600' }}>New updates!</span>
                    )}
                  </div>
                  
                  <div style={{ maxHeight: '250px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map(n => (
                        <div key={n.id} style={{
                          padding: '10px',
                          borderRadius: '8px',
                          backgroundColor: n.read ? 'transparent' : 'var(--bg-tertiary)',
                          borderLeft: n.read ? 'none' : '3px solid var(--accent-color)',
                          fontSize: '13px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}>
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{n.title}</span>
                          <span style={{ color: 'var(--text-secondary)', fontSize: '12px', lineHeight: '1.4' }}>{n.message}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="badge-container" ref={userDropdownRef}>
              <div 
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  padding: '4px 12px 4px 6px',
                  borderRadius: '20px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} 
                />
                <span style={{ fontSize: '14px', fontWeight: '600', maxWidth: '100px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.name}
                </span>
              </div>

              {showUserDropdown && (
                <div style={{
                  position: 'absolute',
                  top: '44px',
                  right: '0',
                  width: '160px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px var(--shadow-color)',
                  padding: '6px',
                  zIndex: 200,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}>
                  {user.role === 'admin' && (
                    <button 
                      onClick={() => { navigate('/admin'); setShowUserDropdown(false); }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--accent-color)',
                        fontWeight: '600',
                        fontSize: '13px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        width: '100%'
                      }}
                    >
                      <ShieldCheck size={16} />
                      Dashboard
                    </button>
                  )}
                  <button 
                    onClick={logout}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%'
                    }}
                  >
                    <LogOut size={16} />
                    Log Out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {hasGoogleClientId ? (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => {
                  alert('Google Auth error. Using simulation mode.');
                  setShowSimLoginModal(true);
                }}
                theme={theme === 'dark' ? 'filled_black' : 'outline'}
                shape="pill"
                size="medium"
              />
            ) : (
              <button 
                className="btn btn-primary"
                onClick={() => setShowSimLoginModal(true)}
              >
                Sign in with Google
              </button>
            )}
          </div>
        )}
      </div>

      {/* Simulated Google Sign-In Modal */}
      {showSimLoginModal && (
        <div className="modal-overlay" onClick={() => setShowSimLoginModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ 
                margin: '0 auto',
                background: 'var(--bg-tertiary)',
                color: 'var(--accent-color)',
                padding: '12px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '48px',
                height: '48px'
              }}>
                <Mail size={24} />
              </div>
              <h2 style={{ fontFamily: 'Outfit', fontSize: '20px' }}>Google Sign-In Simulation</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                Type an email or pick a quick profile to sign in immediately using a JWT session.
              </p>
            </div>

            {/* Quick profiles */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span className="form-label">Quick Sign-In</span>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleQuickLogin('shrutiyadav062106@gmail.com', 'Shruti Yadav (Admin)')}
                style={{ justifyContent: 'flex-start', borderRadius: '8px', padding: '10px' }}
              >
                <img src="https://api.dicebear.com/7.x/adventurer/svg?seed=Shruti" style={{ width: '20px', borderRadius: '50%' }} alt="Admin" />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '13px', fontWeight: '600' }}>Shruti Yadav (Admin)</span>
                  <span style={{ fontSize: '11px', color: 'var(--accent-color)' }}>shrutiyadav062106@gmail.com</span>
                </div>
              </button>

              <button 
                className="btn btn-secondary" 
                onClick={() => handleQuickLogin('john.doe@gmail.com', 'John Doe')}
                style={{ justifyContent: 'flex-start', borderRadius: '8px', padding: '10px' }}
              >
                <img src="https://api.dicebear.com/7.x/adventurer/svg?seed=John" style={{ width: '20px', borderRadius: '50%' }} alt="User" />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <span style={{ fontSize: '13px', fontWeight: '600' }}>John Doe (User)</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>john.doe@gmail.com</span>
                </div>
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ flexGrow: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Or custom email</span>
              <div style={{ flexGrow: 1, height: '1px', backgroundColor: 'var(--border-color)' }}></div>
            </div>

            <form onSubmit={handleSimulatedSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <input 
                  type="email" 
                  className="form-input" 
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </div>
              <div className="form-group">
                <input 
                  type="text" 
                  className="form-input" 
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Your Name (Optional)"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '6px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSimLoginModal(false)}>Close</button>
                <button type="submit" className="btn btn-primary">Sign In</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
