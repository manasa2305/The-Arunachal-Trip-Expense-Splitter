import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import ParticipantManager from '../components/ParticipantManager';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import BalanceDashboard from '../components/BalanceDashboard';
import BalanceCharts from '../components/BalanceCharts';
import SettlementPanel from '../components/SettlementPanel';

function TripPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [balanceData, setBalanceData] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [settlements, setSettlements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('expenses');
  const [editingExpense, setEditingExpense] = useState(null);
  const [showExpenseForm, setShowExpenseForm] = useState(false);

  const loadTripData = useCallback(async () => {
    try {
      setLoading(true);
      const [tripRes, partRes, expRes, balRes, sugRes, setRes] = await Promise.all([
        api.getTrip(tripId),
        api.getParticipants(tripId),
        api.getExpenses(tripId),
        api.getBalances(tripId).catch(() => null),
        api.getSettlementSuggestions(tripId).catch(() => null),
        api.getSettlements(tripId).catch(() => ({ settlements: [] })),
      ]);

      setTrip(tripRes.trip);
      setParticipants(partRes.participants);
      setExpenses(expRes.expenses);
      setBalanceData(balRes);
      setSuggestions(sugRes);
      setSettlements(setRes.settlements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTripData();
  }, [loadTripData]);

  async function handleDeleteExpense(expenseId) {
    if (!window.confirm('Delete this expense? This cannot be undone.')) return;
    try {
      await api.deleteExpense(tripId, expenseId);
      loadTripData();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleEditExpense(expense) {
    setEditingExpense(expense);
    setShowExpenseForm(true);
    setActiveTab('expenses');
  }

  async function handleDeleteTrip() {
    if (!window.confirm('Delete this entire trip and all its data? This cannot be undone.')) return;
    try {
      await api.deleteTrip(tripId);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="loading">Loading trip...</div>;
  if (error && !trip) return <div className="error-banner">{error}</div>;
  if (!trip) return <div className="error-banner">Trip not found</div>;

  const tabs = [
    { id: 'expenses', label: 'Expenses', count: expenses.length },
    { id: 'balances', label: 'Balances' },
    { id: 'settlements', label: 'Settlements' },
  ];

  return (
    <div className="trip-page">
      <div className="trip-header-section">
        <div className="trip-title-row">
          <div>
            <h2>{trip.name}</h2>
            {trip.destination && <p className="trip-destination">{trip.destination}</p>}
          </div>
          <button className="btn btn-danger btn-sm" onClick={handleDeleteTrip}>Delete Trip</button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <ParticipantManager
        tripId={tripId}
        participants={participants}
        onUpdate={loadTripData}
      />

      <div className="tab-navigation">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === 'expenses' && (
          <>
            {!showExpenseForm && !editingExpense ? (
              <button className="btn btn-primary add-expense-btn"
                onClick={() => setShowExpenseForm(true)}>
                + Add Expense
              </button>
            ) : (
              <ExpenseForm
                tripId={tripId}
                participants={participants}
                editingExpense={editingExpense}
                onExpenseAdded={() => {
                  setShowExpenseForm(false);
                  setEditingExpense(null);
                  loadTripData();
                }}
                onCancelEdit={() => {
                  setShowExpenseForm(false);
                  setEditingExpense(null);
                }}
              />
            )}
            <ExpenseList
              expenses={expenses}
              onEdit={handleEditExpense}
              onDelete={handleDeleteExpense}
            />
          </>
        )}

        {activeTab === 'balances' && (
          <>
            <BalanceDashboard balanceData={balanceData} />
            {balanceData && (
              <BalanceCharts
                balances={balanceData.balances}
                expenses={expenses}
              />
            )}
          </>
        )}

        {activeTab === 'settlements' && (
          <SettlementPanel
            tripId={tripId}
            suggestions={suggestions}
            settlements={settlements}
            onUpdate={loadTripData}
          />
        )}
      </div>
    </div>
  );
}

export default TripPage;
