// Defaults to the same origin. In development, Vite proxies /api to the
// backend on port 5000 (see vite.config.js); on Vercel, the root vercel.json
// routes /api to the backend service. Set VITE_API_URL only when the backend
// is hosted on a different origin.
const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  const response = await fetch(url, config);

  // Every API route returns JSON. Anything else (usually an HTML page) means
  // the request never reached the backend, e.g. the backend isn't deployed.
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `The API at ${API_BASE} returned ${contentType.split(';')[0] || 'no content'} instead of JSON. Is the backend running?`
    );
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Health
  health: () => request('/health'),

  // Trips
  getTrips: () => request('/trips'),
  getTrip: (id) => request(`/trips/${id}`),
  createTrip: (data) => request('/trips', { method: 'POST', body: JSON.stringify(data) }),

  updateTrip: (id, data) => request(`/trips/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrip: (id) => request(`/trips/${id}`, { method: 'DELETE' }),

  // Participants
  getParticipants: (tripId) => request(`/trips/${tripId}/participants`),
  addParticipant: (tripId, data) =>
    request(`/trips/${tripId}/participants`, { method: 'POST', body: JSON.stringify(data) }),
  removeParticipant: (tripId, participantId) =>
    request(`/trips/${tripId}/participants/${participantId}`, { method: 'DELETE' }),

  // Expenses
  getExpenses: (tripId) => request(`/trips/${tripId}/expenses`),
  addExpense: (tripId, data) =>
    request(`/trips/${tripId}/expenses`, { method: 'POST', body: JSON.stringify(data) }),
  updateExpense: (tripId, expenseId, data) =>
    request(`/trips/${tripId}/expenses/${expenseId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExpense: (tripId, expenseId) =>
    request(`/trips/${tripId}/expenses/${expenseId}`, { method: 'DELETE' }),

  // Balances
  getBalances: (tripId) => request(`/trips/${tripId}/balances`),

  // Settlements
  getSettlements: (tripId) => request(`/settlements/${tripId}`),
  getSettlementSuggestions: (tripId) => request(`/settlements/${tripId}/suggestions`),
  recordSettlement: (tripId, data) =>
    request(`/settlements/${tripId}`, { method: 'POST', body: JSON.stringify(data) }),
  recordPayment: (tripId, settlementId, data) =>
    request(`/settlements/${tripId}/payments/${settlementId}`, { method: 'POST', body: JSON.stringify(data) }),

  // Sample data
  loadSampleTrip: () => request('/trips/seed-sample', { method: 'POST' }),
};
