import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

function HomePage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadTrips();
  }, []);

  async function loadTrips() {
    try {
      setLoading(true);
      const data = await api.getTrips();
      setTrips(data.trips || []);
    } catch (err) {
      setError('Could not load trips. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="home-page">
      <section className="hero-section">
        <h2>Your Trips</h2>
        <p>Create a trip to start splitting expenses with friends.</p>
      </section>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="loading">Loading trips...</div>
      ) : trips.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🏔️</div>
          <h3>No trips yet</h3>
          <p>Create your first trip to get started!</p>
        </div>
      ) : (
        <div className="trips-grid">
          {trips.map((trip) => (
            <div
              key={trip.id}
              className="trip-card"
              onClick={() => navigate(`/trip/${trip.id}`)}
            >
              <h3>{trip.name}</h3>
              <p className="trip-destination">{trip.destination}</p>
              <p className="trip-date">
                {new Date(trip.created_at).toLocaleDateString('en-IN')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;
