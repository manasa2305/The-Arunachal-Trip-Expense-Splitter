import { useState } from 'react';
import { api } from '../services/api';
import { showToast } from './Toast';
import { UserPlus, X } from 'lucide-react';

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

  const colors = ['#6C3CE1', '#24A879', '#E5A630', '#E45B70', '#8B5CF6', '#0891B2', '#D946EF', '#059669'];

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
              <X size={14} />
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
          <UserPlus size={14} />
          {loading ? 'Adding...' : 'Add'}
        </button>
      </form>
    </div>
  );
}

export default ParticipantManager;
