import { Link } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';

function Layout({ children }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="app-layout">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="app-header">
        <div className="header-content">
          <Link to="/" className="logo-link">
            <span className="logo-icon" aria-hidden="true">⛰️</span>
            <h1 className="logo-text">Trip Splitter</h1>
          </Link>
          <div className="header-right">
            <p className="tagline">Split expenses, not friendships</p>
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle dark mode">
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </div>
      </header>
      <main className="app-main" id="main-content">
        {children}
      </main>
      <footer className="app-footer">
        <p>Arunachal Trip Expense Splitter</p>
      </footer>
    </div>
  );
}

export default Layout;
