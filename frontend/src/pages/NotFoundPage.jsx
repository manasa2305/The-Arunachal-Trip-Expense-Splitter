import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPinOff, Home } from 'lucide-react';

function NotFoundPage() {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = '404 — Page Not Found';
  }, []);

  return (
    <div className="error-page">
      <div className="error-page-icon">
        <MapPinOff size={48} />
      </div>
      <h2>404 — Page Not Found</h2>
      <p>The page you're looking for doesn't exist.</p>
      <button className="btn btn-primary" onClick={() => navigate('/')}>
        <Home size={14} style={{ marginRight: '4px' }} /> Go Home
      </button>
    </div>
  );
}

export default NotFoundPage;
