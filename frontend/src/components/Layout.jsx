import { Link } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';
import { Moon, Sun } from 'lucide-react';

function Layout({ children }) {
  const { theme, toggleTheme } = useTheme();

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
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle dark mode">
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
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
