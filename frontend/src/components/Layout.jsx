import { Link } from 'react-router-dom';

function Layout({ children }) {
  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-content">
          <Link to="/" className="logo-link">
            <span className="logo-icon">⛰️</span>
            <h1 className="logo-text">Trip Splitter</h1>
          </Link>
          <p className="tagline">Split expenses, not friendships</p>
        </div>
      </header>
      <main className="app-main">
        {children}
      </main>
      <footer className="app-footer">
        <p>Arunachal Trip Expense Splitter</p>
      </footer>
    </div>
  );
}

export default Layout;
