import { useState } from 'react';
import { api } from '../services/api';
import { formatRupees } from '../utils/format';
import { showToast } from './Toast';
import { ArrowRight, CheckCircle, CreditCard, PartyPopper, Clock, Banknote, X } from 'lucide-react';

function SettlementPanel({ tripId, suggestions, settlements, onUpdate }) {
  const [recording, setRecording] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleRecordSettlement(transfer) {
    setLoading(true);
    setError('');
    try {
      await api.recordSettlement(tripId, {
        payer_id: transfer.from_id,
        receiver_id: transfer.to_id,
        amount_paise: transfer.amount_paise,
      });
      showToast('Settlement recorded');
      onUpdate();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRecordPayment(settlementId) {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      setError('Enter a valid payment amount');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.recordPayment(tripId, settlementId, {
        amount_paise: Math.round(parseFloat(paymentAmount) * 100),
        note: paymentNote,
      });
      showToast('Payment recorded');
      setRecording(null);
      setPaymentAmount('');
      setPaymentNote('');
      onUpdate();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  function generateUpiLink(payerName, receiverName, amountPaise) {
    const amount = (amountPaise / 100).toFixed(2);
    const note = encodeURIComponent(`Trip settlement: ${payerName} to ${receiverName}`);
    return `upi://pay?am=${amount}&cu=INR&tn=${note}`;
  }

  const filteredTransfers = suggestions ? suggestions.transfers.filter(t => {
    if (!settlements || settlements.length === 0) return true;
    return !settlements.some(
      s => s.payer_id === t.from_id && s.receiver_id === t.to_id && s.amount_paise === t.amount_paise
    );
  }) : [];

  function statusIcon(status) {
    if (status === 'paid') return <CheckCircle size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />;
    if (status === 'partial') return <Clock size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />;
    return null;
  }

  return (
    <div className="settlement-panel">
      <h3><Banknote size={18} style={{ verticalAlign: '-3px', marginRight: '6px', color: 'var(--color-primary)' }} />Settlement</h3>
      {error && <div className="error-banner">{error}</div>}

      {suggestions && filteredTransfers.length > 0 && (
        <div className="settlement-suggestions card">
          <h4>Suggested Transfers ({filteredTransfers.length} remaining)</h4>
          <p className="settlement-total">
            Total to settle: {formatRupees(filteredTransfers.reduce((sum, t) => sum + t.amount_paise, 0))}
          </p>
          <div className="transfer-list">
            {filteredTransfers.map((t, idx) => (
              <div key={idx} className="transfer-card">
                <div className="transfer-flow">
                  <span className="transfer-from">{t.from_name}</span>
                  <span className="transfer-arrow"><ArrowRight size={18} /></span>
                  <span className="transfer-to">{t.to_name}</span>
                </div>
                <div className="transfer-amount">{formatRupees(t.amount_paise)}</div>
                <div className="transfer-actions">
                  <button className="btn btn-primary btn-sm" disabled={loading}
                    onClick={() => handleRecordSettlement(t)}>
                    <CheckCircle size={14} /> Record Settlement
                  </button>
                  <a className="btn btn-secondary btn-sm"
                    href={generateUpiLink(t.from_name, t.to_name, t.amount_paise)}
                    target="_blank" rel="noopener noreferrer">
                    <CreditCard size={14} /> UPI Pay
                  </a>
                </div>
                <p className="upi-note">
                  UPI link opens your payment app. It does not confirm payment automatically.
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {suggestions && filteredTransfers.length === 0 && (
        <div className="card">
          <div className="empty-state-sm settled-celebration">
            <div className="settled-icon">
              <PartyPopper size={32} />
            </div>
            <p>All settled! No transfers needed.</p>
          </div>
        </div>
      )}

      {settlements && settlements.length > 0 && (
        <div className="settlement-history card">
          <h4><Clock size={15} style={{ verticalAlign: '-2px', marginRight: '6px' }} />Settlement History</h4>
          {settlements.map(s => (
            <div key={s.id} className="settlement-record">
              <div className="settlement-header-row">
                <div>
                  <strong>{s.payer_name}</strong>
                  <ArrowRight size={14} style={{ verticalAlign: '-2px', margin: '0 4px', color: 'var(--color-text-secondary)' }} />
                  <strong>{s.receiver_name}</strong>
                </div>
                <div className="settlement-amounts">
                  <span>{formatRupees(s.amount_paise)}</span>
                  <span className={`badge ${s.status === 'paid' ? 'badge-positive' : s.status === 'partial' ? 'badge-neutral' : 'badge-negative'}`}>
                    {statusIcon(s.status)}
                    {s.status}
                  </span>
                </div>
              </div>

              {s.remaining_paise > 0 && (
                <div className="settlement-remaining">
                  Remaining: {formatRupees(s.remaining_paise)}
                </div>
              )}

              {s.payments && s.payments.length > 0 && (
                <div className="payment-history">
                  {s.payments.map(p => (
                    <div key={p.id} className="payment-row">
                      <span><CheckCircle size={12} style={{ verticalAlign: '-1px', marginRight: '4px', color: 'var(--color-success)' }} />Paid {formatRupees(p.amount_paise)}</span>
                      {p.note && <span className="payment-note">{p.note}</span>}
                    </div>
                  ))}
                </div>
              )}

              {s.status !== 'paid' && (
                <>
                  {recording === s.id ? (
                    <div className="payment-form">
                      <input className="form-input" type="number" step="0.01" min="0.01"
                        placeholder="Amount (₹)" value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)} />
                      <input className="form-input" type="text" placeholder="Note (optional)"
                        value={paymentNote} onChange={(e) => setPaymentNote(e.target.value)} />
                      <div className="payment-form-actions">
                        <button className="btn btn-primary btn-sm" disabled={loading}
                          onClick={() => handleRecordPayment(s.id)}>
                          {loading ? 'Recording...' : (<><CheckCircle size={13} /> Record Payment</>)}
                        </button>
                        <button className="btn btn-secondary btn-sm"
                          onClick={() => { setRecording(null); setPaymentAmount(''); setPaymentNote(''); }}>
                          <X size={13} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button className="btn btn-secondary btn-sm"
                      onClick={() => setRecording(s.id)}>
                      <Banknote size={13} style={{ marginRight: '4px' }} /> Record Partial Payment
                    </button>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SettlementPanel;
