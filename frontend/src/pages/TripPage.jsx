import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import ParticipantManager from '../components/ParticipantManager';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import BalanceDashboard from '../components/BalanceDashboard';
import BalanceCharts from '../components/BalanceCharts';
import SettlementPanel from '../components/SettlementPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { showToast } from '../components/Toast';
import { exportTripCsv } from '../utils/exportCsv';
import { ArrowLeft, Download, Trash2, Plus, Pencil, Check, X, Receipt, Scale, Banknote } from 'lucide-react';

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
  const [confirmAction, setConfirmAction] = useState(null);
  const [editingTrip, setEditingTrip] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDest, setEditDest] = useState('');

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

  useEffect(() => {
    document.title = trip ? `${trip.name} — Trip Splitter` : 'Loading... — Trip Splitter';
  }, [trip]);

  function handleDeleteExpense(expenseId) {
    setConfirmAction({
      message: 'Delete this expense? This cannot be undone.',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await api.deleteExpense(tripId, expenseId);
          showToast('Expense deleted');
          loadTripData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  }

  function handleEditExpense(expense) {
    setEditingExpense(expense);
    setShowExpenseForm(true);
    setActiveTab('expenses');
  }

  function handleDeleteTrip() {
    setConfirmAction({
      message: 'Delete this entire trip and all its data? This cannot be undone.',
      onConfirm: async () => {
        setConfirmAction(null);
        try {
          await api.deleteTrip(tripId);
          showToast('Trip deleted');
          navigate('/');
        } catch (err) {
          showToast(err.message, 'error');
        }
      },
    });
  }

  function startEditTrip() {
    setEditName(trip.name);
    setEditDest(trip.destination || '');
    setEditingTrip(true);
  }

  async function saveEditTrip() {
    if (!editName.trim()) {
      showToast('Trip name is required', 'error');
      return;
    }
    try {
      await api.updateTrip(tripId, { name: editName.trim(), destination: editDest.trim() });
      showToast('Trip updated');
      setEditingTrip(false);
      loadTripData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  if (loading) return <LoadingSpinner message="Loading trip..." />;
  if (error && !trip) {
    return (
      <div className="error-page">
        <h2>Failed to load trip</h2>
        <p>{error}</p>
        <div className="error-page-actions">
          <button className="btn btn-primary" onClick={loadTripData}>Retry</button>
          <button className="btn btn-secondary" onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div>
    );
  }
  if (!trip) {
    return (
      <div className="error-page">
        <h2>Trip not found</h2>
        <p>The trip you're looking for doesn't exist or was deleted.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const tabs = [
    { id: 'expenses', label: 'Expenses', icon: Receipt, count: expenses.length },
    { id: 'balances', label: 'Balances', icon: Scale },
    { id: 'settlements', label: 'Settlements', icon: Banknote },
  ];

  return (
    <div className="trip-page">
      <Link to="/" className="back-link"><ArrowLeft size={14} /> All Trips</Link>
      <div className="trip-header-section">
        {editingTrip ? (
          <div className="trip-edit-form">
            <div className="form-group">
              <input className="form-input trip-edit-name" type="text" value={editName}
                onChange={(e) => setEditName(e.target.value)} placeholder="Trip name" autoFocus />
            </div>
            <div className="form-group">
              <input className="form-input" type="text" value={editDest}
                onChange={(e) => setEditDest(e.target.value)} placeholder="Destination (optional)" />
            </div>
            <div className="trip-edit-actions">
              <button className="btn btn-primary btn-sm" onClick={saveEditTrip}><Check size={14} /> Save</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditingTrip(false)}><X size={14} /> Cancel</button>
            </div>
          </div>
        ) : (
          <div className="trip-title-row">
            <div className="trip-title-group" onClick={startEditTrip} title="Click to edit trip details">
              <h2>{trip.name}</h2>
              {trip.destination && <p className="trip-destination">{trip.destination}</p>}
              <span className="edit-hint"><Pencil size={10} style={{ verticalAlign: '-1px', marginRight: '3px' }} />Click to edit</span>
            </div>
            <div className="trip-header-actions">
              {expenses.length > 0 && (
                <button className="btn btn-secondary btn-sm" onClick={() => {
                  exportTripCsv(trip, expenses, balanceData);
                  showToast('CSV exported');
                }}>
                  <Download size={14} /> Export CSV
                </button>
              )}
              <button className="btn btn-danger btn-sm" onClick={handleDeleteTrip}>
                <Trash2 size={14} /> Delete Trip
              </button>
            </div>
          </div>
        )}
      </div>

      <ParticipantManager
        tripId={tripId}
        participants={participants}
        onUpdate={loadTripData}
      />

      <div className="tab-navigation">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} className="tab-icon" />
              <span className="tab-label">{tab.label}</span>
              {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
            </button>
          );
        })}
      </div>

      <div className="bottom-nav">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`bottom-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={20} />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="bottom-nav-badge">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="tab-content">
        {activeTab === 'expenses' && (
          <>
            {participants.length === 0 ? (
              <div className="empty-state-sm">
                <p>Add at least one participant above to start adding expenses.</p>
              </div>
            ) : !showExpenseForm && !editingExpense ? (
              <button className="btn btn-primary add-expense-btn"
                onClick={() => setShowExpenseForm(true)}>
                <Plus size={16} /> Add Expense
              </button>
            ) : (
              <ExpenseForm
                tripId={tripId}
                participants={participants}
                editingExpense={editingExpense}
                onExpenseAdded={() => {
                  setShowExpenseForm(false);
                  setEditingExpense(null);
                  showToast(editingExpense ? 'Expense updated' : 'Expense added');
                  loadTripData();
                }}
                onCancelEdit={() => {
                  setShowExpenseForm(false);
                  setEditingExpense(null);
                }}
              />
            )}
            {expenses.length === 0 && !showExpenseForm ? (
              <div className="empty-state-sm">
                <p>No expenses yet. Add your first expense to start tracking costs.</p>
              </div>
            ) : (
              <ExpenseList
                expenses={expenses}
                onEdit={handleEditExpense}
                onDelete={handleDeleteExpense}
              />
            )}
          </>
        )}

        {activeTab === 'balances' && (
          <>
            {expenses.length === 0 ? (
              <div className="empty-state-sm">
                <p>Add some expenses first to see balance calculations.</p>
              </div>
            ) : (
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
          </>
        )}

        {activeTab === 'settlements' && (
          <>
            {expenses.length === 0 ? (
              <div className="empty-state-sm">
                <p>Add expenses first to see settlement suggestions.</p>
              </div>
            ) : (
              <SettlementPanel
                tripId={tripId}
                suggestions={suggestions}
                settlements={settlements}
                onUpdate={loadTripData}
              />
            )}
          </>
        )}
      </div>

      {confirmAction && (
        <ConfirmDialog
          message={confirmAction.message}
          onConfirm={confirmAction.onConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}

export default TripPage;
