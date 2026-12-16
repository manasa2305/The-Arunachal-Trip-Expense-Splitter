import { useState } from 'react';
import { Plus } from 'lucide-react';

function CreateTripForm({ onTripCreated }) {
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({});

  const nameError = touched.name && !name.trim() ? 'Trip name is required' : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ name: true });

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
      setTouched({});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="create-trip-form card" onSubmit={handleSubmit} noValidate>
      <h3>Create New Trip</h3>
      {error && <div className="error-banner">{error}</div>}
      <div className="form-row">
        <div className="form-group">
          <label htmlFor="trip-name">Trip Name *</label>
          <input
            id="trip-name"
            className={`form-input ${nameError ? 'form-input-error' : ''}`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(prev => ({ ...prev, name: true }))}
            placeholder="e.g. The Arunachal Trip"
            required
            aria-invalid={!!nameError}
            aria-describedby={nameError ? 'trip-name-err' : undefined}
          />
          {nameError && <span id="trip-name-err" className="field-error">{nameError}</span>}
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
          <Plus size={16} />
          {loading ? 'Creating...' : 'Create Trip'}
        </button>
      </div>
    </form>
  );
}

export default CreateTripForm;
