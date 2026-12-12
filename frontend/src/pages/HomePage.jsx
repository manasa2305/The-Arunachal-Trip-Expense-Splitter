import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { formatRupees } from '../utils/format';
import CreateTripForm from '../components/CreateTripForm';

function HomePage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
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

  async function handleTripCreated(tripData) {
    const data = await api.createTrip(tripData);
    navigate(`/trip/${data.trip.id}`);
  }

  async function handleLoadSample() {
    setLoadingSample(true);
    try {
      const data = await api.loadSampleTrip();
      navigate(`/trip/${data.trip.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSample(false);
    }
  }

  return (
    <div className="home-page">
      <section className="hero-section">
        <h2>Your Trips</h2>
        <p>Create a trip to start splitting expenses with friends.</p>
      </section>

      <CreateTripForm onTripCreated={handleTripCreated} />

      <div className="sample-trip-section">
        <button className="btn btn-secondary" onClick={handleLoadSample} disabled={loadingSample}>
          {loadingSample ? 'Loading...' : 'Load Sample Arunachal Trip'}
        </button>
        <span className="sample-hint">Load the PDF worked example with pre-filled data</span>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="loading">Loading trips...</div>
      ) : trips.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🏔️</div>
          <h3>No trips yet</h3>
          <p>Create your first trip or load the sample to get started!</p>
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
              <div className="trip-stats">
                <span>{trip.participant_count} participants</span>
                <span>{formatRupees(trip.total_expense_paise || 0)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;
