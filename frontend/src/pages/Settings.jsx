import React from 'react';
import { Sun, Moon, User, HelpCircle, Laptop } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const Settings = () => {
  const { user, theme, toggleTheme } = useAuth();

  return (
    <div className="main-content" style={{ maxWidth: '600px', margin: '0 auto', width: '100%' }}>
      <h1 style={{ fontSize: '32px', fontFamily: 'Outfit', marginBottom: '24px' }}>Settings</h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Profile Card Section */}
        <section style={{
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Outfit' }}>
            <User size={20} color="var(--accent-color)" />
            Profile Account
          </h2>
          
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <img 
                src={user.avatar} 
                alt={user.name} 
                style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontWeight: '700', fontSize: '16px' }}>{user.name}</span>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{user.email}</span>
                <span style={{ 
                  fontSize: '11px', 
                  fontWeight: '600', 
                  textTransform: 'uppercase', 
                  color: user.role === 'admin' ? 'var(--accent-color)' : 'var(--text-secondary)' 
                }}>
                  Role: {user.role}
                </span>
              </div>
            </div>
          ) : (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', fontStyle: 'italic' }}>
              You are signed in as a Guest. Sign in with Google to enable profile details.
            </p>
          )}
        </section>

        {/* Display Customizer Section */}
        <section style={{
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Outfit' }}>
            <Laptop size={20} color="var(--accent-color)" />
            Aesthetic Customization
          </h2>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span style={{ fontWeight: '600', fontSize: '14px' }}>Theme Mode</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Toggle between light and dark backgrounds</span>
            </div>
            
            <button 
              className="btn btn-secondary" 
              onClick={toggleTheme}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '120px' }}
            >
              {theme === 'dark' ? (
                <>
                  <Sun size={16} />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon size={16} />
                  Dark Mode
                </>
              )}
            </button>
          </div>
        </section>

        {/* About Section */}
        <section style={{
          backgroundColor: 'var(--card-bg)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'Outfit' }}>
            <HelpCircle size={20} color="var(--accent-color)" />
            About Melodify
          </h2>

          <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
            Melodify is a premium, state-of-the-art music streaming web application designed to demonstrate beautiful modern layouts, responsive streaming playback, and high-performance database interactions.
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '8px' }}>
            <span>Version: 1.0.0 (Production Ready)</span>
            <span>Created for pairing with Antigravity</span>
          </div>
        </section>

      </div>
    </div>
  );
};
