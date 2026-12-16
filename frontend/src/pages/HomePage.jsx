import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { formatRupees } from '../utils/format';
import CreateTripForm from '../components/CreateTripForm';
import LoadingSpinner from '../components/LoadingSpinner';
import { showToast } from '../components/Toast';
import { MapPin, Users, Search, X, Sparkles, ArrowRight } from 'lucide-react';

function HomePage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Trip Splitter — Split expenses, not friendships';
  }, []);

  useEffect(() => {
    loadTrips();
  }, []);

  async function loadTrips() {
    try {
      setLoading(true);
      const data = await api.getTrips();
      setTrips(data.trips || []);
    } catch (err) {
      setError('Could not load trips. Make sure the backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  }

  async function handleTripCreated(tripData) {
    const data = await api.createTrip(tripData);
    showToast(`Trip "${data.trip.name}" created!`);
    navigate(`/trip/${data.trip.id}`);
  }

  async function handleLoadSample() {
    setLoadingSample(true);
    try {
      const data = await api.loadSampleTrip();
      showToast('Sample trip loaded with 4 participants and 3 expenses');
      navigate(`/trip/${data.trip.id}`);
    } catch (err) {
      showToast(err.message, 'error');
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
          <Sparkles size={15} />
          {loadingSample ? 'Loading...' : 'Load Sample Arunachal Trip'}
        </button>
        <span className="sample-hint">Load the PDF worked example with pre-filled data</span>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="error-retry" onClick={loadTrips}>Retry</button>
        </div>
      )}

      {loading ? (
        <LoadingSpinner message="Loading trips..." />
      ) : trips.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <path d="M32 8L4 56h56L32 8z" fill="#F1EDFF" stroke="#6C3CE1" strokeWidth="2"/>
              <circle cx="32" cy="20" r="3" fill="#6C3CE1"/>
              <path d="M20 40h24M24 46h16" stroke="#6C3CE1" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <h3>No trips yet</h3>
          <p>Create your first trip above or load the sample to get started!</p>
        </div>
      ) : (
        <>
          {trips.length > 3 && (
            <div className="search-bar">
              <input
                className="form-input search-input"
                type="text"
                placeholder="Search trips..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="search-clear" onClick={() => setSearchQuery('')}>
                  <X size={16} />
                </button>
              )}
            </div>
          )}
          {(() => {
            const filtered = searchQuery.trim()
              ? trips.filter(t =>
                  t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  (t.destination || '').toLowerCase().includes(searchQuery.toLowerCase())
                )
              : trips;
            return filtered.length === 0 ? (
              <div className="empty-state-sm">
                <p>No trips match "{searchQuery}"</p>
              </div>
            ) : (
              <div className="trips-grid">
                {filtered.map((trip) => (
                  <div
                    key={trip.id}
                    className="trip-card"
                    onClick={() => navigate(`/trip/${trip.id}`)}
                  >
                    <h3>{trip.name}</h3>
                    {trip.destination && (
                      <p className="trip-destination">
                        <MapPin size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '3px' }} />
                        {trip.destination}
                      </p>
                    )}
                    <div className="trip-stats">
                      <span><Users size={13} style={{ verticalAlign: '-2px' }} /> {trip.participant_count || 0} participants</span>
                      <span>{formatRupees(trip.total_expense_paise || 0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}

export default HomePage;
