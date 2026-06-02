import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';

// Contexts
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AudioProvider } from './contexts/AudioContext';
import { LibraryProvider } from './contexts/LibraryContext';

// Components
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { Player } from './components/Player';
import { ErrorBoundary } from './components/ErrorBoundary';

// Pages
import { Home } from './pages/Home';
import { Search } from './pages/Search';
import { Library } from './pages/Library';
import { GenrePage } from './pages/GenrePage';
import { ArtistPage } from './pages/ArtistPage';
import { AlbumPage } from './pages/AlbumPage';
import { PlaylistPage } from './pages/PlaylistPage';
import { Settings } from './pages/Settings';
import { AdminDashboard } from './pages/AdminDashboard';

// Secure Admin Route Protection
const ProtectedAdminRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return <div className="main-content">Loading session security...</div>;

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

// Main Layout Wrapper
const MainLayout = () => {
  return (
    <div className="app-container">
      <Sidebar />
      <Topbar />
      <Routes>
        <Route path="/" element={<ErrorBoundary><Home /></ErrorBoundary>} />
        <Route path="/search" element={<ErrorBoundary><Search /></ErrorBoundary>} />
        <Route path="/library" element={<ErrorBoundary><Library /></ErrorBoundary>} />
        <Route path="/genre/:id" element={<ErrorBoundary><GenrePage /></ErrorBoundary>} />
        <Route path="/artist/:id" element={<ErrorBoundary><ArtistPage /></ErrorBoundary>} />
        <Route path="/album/:id" element={<ErrorBoundary><AlbumPage /></ErrorBoundary>} />
        <Route path="/playlist/:id" element={<ErrorBoundary><PlaylistPage /></ErrorBoundary>} />
        <Route path="/settings" element={<ErrorBoundary><Settings /></ErrorBoundary>} />
        <Route 
          path="/admin" 
          element={
            <ProtectedAdminRoute>
              <ErrorBoundary>
                <AdminDashboard />
              </ErrorBoundary>
            </ProtectedAdminRoute>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Player />
      <div 
        id="youtube-player-iframe" 
        style={{
          position: 'absolute',
          top: '-9999px',
          left: '-9999px',
          width: '1px',
          height: '1px',
          opacity: 0,
          pointerEvents: 'none'
        }}
      ></div>
    </div>
  );
};

function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  
  React.useEffect(() => {
    console.log("Melodify App initialized. Client ID:", googleClientId ? "Loaded" : "Not Set");
  }, [googleClientId]);

  const appContent = (
    <ErrorBoundary>
      <AuthProvider>
        <AudioProvider>
          <LibraryProvider>
            <Router>
              <MainLayout />
            </Router>
          </LibraryProvider>
        </AudioProvider>
      </AuthProvider>
    </ErrorBoundary>
  );

  if (googleClientId) {
    return (
      <GoogleOAuthProvider clientId={googleClientId}>
        {appContent}
      </GoogleOAuthProvider>
    );
  }

  return appContent;
}

export default App;
