import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../context/AuthContext';
import { Moon, Sun, LogIn, LogOut, UserCircle } from 'lucide-react';

function Layout({ children }) {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="app-layout">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="app-header">
        <div className="header-content">
          <Link to="/" className="logo-link">
            <img src="/favicon.svg" alt="" width="24" height="24" />
            <h1 className="logo-text">TripTally</h1>
          </Link>
          <div className="header-right">
            <p className="tagline">Split expenses, not friendships</p>
            <div className="header-actions">
              <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle dark mode">
                {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </button>
              {isAuthenticated ? (
                <div className="user-menu">
                  <span className="user-name">
                    <UserCircle size={16} />
                    {user.full_name}
                  </span>
                  <button className="btn-icon" onClick={handleLogout} aria-label="Log out" title="Log out">
                    <LogOut size={16} />
                  </button>
                </div>
              ) : (
                <Link to="/auth" className="btn-icon" aria-label="Sign in" title="Sign in">
                  <LogIn size={16} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="app-main" id="main-content">
        {children}
      </main>
      <footer className="app-footer">
        <p>TripTally</p>
      </footer>
    </div>
  );
}

export default Layout;
