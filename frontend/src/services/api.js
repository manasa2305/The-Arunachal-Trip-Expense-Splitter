const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getAuthHeaders() {
  const token = localStorage.getItem('triptally_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers,
    },
    ...options,
  };
  config.headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
    ...options.headers,
  };

  const response = await fetch(url, config);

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

  // Auth
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getProfile: () => request('/auth/profile'),
  changePassword: (data) => request('/auth/password', { method: 'PUT', body: JSON.stringify(data) }),

  // Membership
  getMyTrips: () => request('/membership/my-trips'),
  redeemInvite: (data) => request('/membership/redeem', { method: 'POST', body: JSON.stringify(data) }),
  createInvite: (tripId, data) =>
    request(`/membership/trips/${tripId}/invites`, { method: 'POST', body: JSON.stringify(data) }),
  createAllInvites: (tripId) =>
    request(`/membership/trips/${tripId}/invites/all`, { method: 'POST' }),
  getInvites: (tripId) => request(`/membership/trips/${tripId}/invites`),
  getLinkedParticipants: (tripId) => request(`/membership/trips/${tripId}/linked`),
  revokeInvite: (inviteId) => request(`/membership/invites/${inviteId}`, { method: 'DELETE' }),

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
