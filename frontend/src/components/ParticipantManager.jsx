import { useState } from 'react';
import { api } from '../services/api';
import { showToast } from './Toast';

function ParticipantManager({ tripId, participants, onUpdate }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError('');

    try {
      await api.addParticipant(tripId, { name: name.trim() });
      showToast(`${name.trim()} added`);
      setName('');
      onUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRemove(participantId) {
    if (!window.confirm('Remove this participant? This only works if they have no expenses.')) return;

    try {
      await api.removeParticipant(tripId, participantId);
      showToast('Participant removed');
      onUpdate();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const colors = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#be185d', '#65a30d'];

  return (
    <div className="participant-manager card">
      <h3>Participants ({participants.length})</h3>
      {error && <div className="error-banner">{error}</div>}

      <div className="participant-list">
        {participants.map((p, idx) => (
          <div key={p.id} className="participant-chip">
            <span
              className="participant-avatar"
              style={{ background: colors[idx % colors.length] }}
            >
              {p.name.charAt(0).toUpperCase()}
            </span>
            <span className="participant-name">{p.name}</span>
            <button
              className="participant-remove"
              onClick={() => handleRemove(p.id)}
              title="Remove participant"
            >
              &times;
            </button>
          </div>
        ))}
      </div>

      <form className="add-participant-form" onSubmit={handleAdd}>
        <input
          className="form-input"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add participant name"
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
          {loading ? 'Adding...' : 'Add'}
        </button>
      </form>
    </div>
  );
}

export default ParticipantManager;
