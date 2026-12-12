import { useState } from 'react';

function CreateTripForm({ onTripCreated }) {
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Trip name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onTripCreated({ name: name.trim(), destination: destination.trim() });
      setName('');
      setDestination('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="create-trip-form card" onSubmit={handleSubmit}>
      <h3>Create New Trip</h3>
      {error && <div className="error-banner">{error}</div>}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="trip-name">Trip Name *</label>
          <input
            id="trip-name"
            className="form-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. The Arunachal Trip"
          />
        </div>
        <div className="form-group">
          <label htmlFor="trip-dest">Destination</label>
          <input
            id="trip-dest"
            className="form-input"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g. Arunachal Pradesh"
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Creating...' : 'Create Trip'}
        </button>
      </div>
    </form>
  );
}

export default CreateTripForm;
