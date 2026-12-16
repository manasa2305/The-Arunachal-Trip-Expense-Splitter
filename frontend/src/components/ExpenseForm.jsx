import { useState } from 'react';
import { api } from '../services/api';
import { Receipt, Calendar, Users, Tag, Percent, Plus, X, ShoppingBag, Save } from 'lucide-react';

function ExpenseForm({ tripId, participants, onExpenseAdded, editingExpense, onCancelEdit }) {
  const isEditing = !!editingExpense;

  const [description, setDescription] = useState(editingExpense?.description || '');
  const [payerId, setPayerId] = useState(editingExpense?.payer_id || '');
  const [totalAmount, setTotalAmount] = useState(
    editingExpense ? (editingExpense.total_amount_paise / 100).toString() : ''
  );
  const [splitType, setSplitType] = useState(editingExpense?.split_type || 'equal');
  const [expenseDate, setExpenseDate] = useState(
    editingExpense?.expense_date?.split('T')[0] || new Date().toISOString().split('T')[0]
  );
  const [selectedParticipants, setSelectedParticipants] = useState(
    editingExpense?.shares?.filter(s => s.share_amount_paise > 0).map(s => s.participant_id) || []
  );
  const [items, setItems] = useState(
    editingExpense?.items?.map(item => ({
      item_name: item.item_name,
      base_amount: (item.base_amount_paise / 100).toString(),
      tax_rate: item.tax_rate.toString(),
      participant_ids: item.participants?.map(p => p.participant_id) || [],
    })) || [{ item_name: '', base_amount: '', tax_rate: '0', participant_ids: [] }]
  );
  const [couponCode, setCouponCode] = useState(editingExpense?.coupon_code || '');
  const [cashbackAmount, setCashbackAmount] = useState(
    editingExpense?.cashback_paise ? (editingExpense.cashback_paise / 100).toString() : ''
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({});

  function toggleParticipant(pid) {
    setSelectedParticipants(prev =>
      prev.includes(pid) ? prev.filter(id => id !== pid) : [...prev, pid]
    );
  }

  function toggleItemParticipant(itemIndex, pid) {
    setItems(prev => prev.map((item, i) => {
      if (i !== itemIndex) return item;
      const ids = item.participant_ids.includes(pid)
        ? item.participant_ids.filter(id => id !== pid)
        : [...item.participant_ids, pid];
      return { ...item, participant_ids: ids };
    }));
  }

  function addItem() {
    setItems(prev => [...prev, { item_name: '', base_amount: '', tax_rate: '0', participant_ids: [] }]);
  }

  function removeItem(index) {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  }

  function updateItem(index, field, value) {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  }

  const descError = touched.desc && !description.trim() ? 'Description is required' : '';
  const payerError = touched.payer && !payerId ? 'Select who paid' : '';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setTouched({ desc: true, payer: true });

    if (!description.trim()) return setError('Description is required');
    if (!payerId) return setError('Select who paid');
    if (splitType !== 'itemized' && (!totalAmount || parseFloat(totalAmount) <= 0)) {
      return setError('Enter a valid amount');
    }
    if (splitType === 'subset' && selectedParticipants.length === 0) {
      return setError('Select at least one participant for subset split');
    }
    if (splitType === 'itemized') {
      for (const item of items) {
        if (!item.item_name.trim()) return setError('All items need a name');
        if (!item.base_amount || parseFloat(item.base_amount) <= 0) return setError(`Enter a valid amount for "${item.item_name}"`);
        if (item.participant_ids.length === 0) return setError(`Select participants for "${item.item_name}"`);
      }
    }

    const cashback = parseFloat(cashbackAmount) || 0;
    if (cashback < 0) return setError('Cashback cannot be negative');
    const computedTotal = splitType === 'itemized' ? computeItemizedTotal() : parseFloat(totalAmount) || 0;
    if (cashback > 0 && cashback >= computedTotal) {
      return setError('Cashback must be less than the total amount');
    }

    setLoading(true);

    const payload = {
      description: description.trim(),
      payer_id: parseInt(payerId),
      total_amount: splitType === 'itemized'
        ? items.reduce((sum, item) => {
            const base = parseFloat(item.base_amount) || 0;
            const tax = base * (parseFloat(item.tax_rate) || 0) / 100;
            return sum + base + tax;
          }, 0)
        : parseFloat(totalAmount),
      split_type: splitType,
      expense_date: expenseDate,
      coupon_code: couponCode.trim(),
      cashback_amount: cashback,
    };

    if (splitType === 'subset') {
      payload.participant_ids = selectedParticipants;
    }

    if (splitType === 'itemized') {
      payload.items = items.map(item => ({
        item_name: item.item_name.trim(),
        base_amount: parseFloat(item.base_amount),
        tax_rate: parseFloat(item.tax_rate) || 0,
        participant_ids: item.participant_ids,
      }));
    }

    try {
      if (isEditing) {
        await api.updateExpense(tripId, editingExpense.id, payload);
      } else {
        await api.addExpense(tripId, payload);
      }
      resetForm();
      onExpenseAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setDescription('');
    setPayerId('');
    setTotalAmount('');
    setSplitType('equal');
    setSelectedParticipants([]);
    setItems([{ item_name: '', base_amount: '', tax_rate: '0', participant_ids: [] }]);
    setCouponCode('');
    setCashbackAmount('');
    setError('');
    if (onCancelEdit) onCancelEdit();
  }

  function computeItemizedTotal() {
    return items.reduce((sum, item) => {
      const base = parseFloat(item.base_amount) || 0;
      const tax = base * (parseFloat(item.tax_rate) || 0) / 100;
      return sum + base + tax;
    }, 0);
  }

  const splitTypeConfig = [
    { key: 'equal', label: 'Equal Split', icon: Users },
    { key: 'subset', label: 'Subset Split', icon: Users },
    { key: 'itemized', label: 'Itemized Bill', icon: Receipt },
  ];

  if (participants.length < 1) {
    return (
      <div className="card">
        <p className="placeholder-text">Add at least one participant before creating expenses.</p>
      </div>
    );
  }

  return (
    <form className="expense-form card" onSubmit={handleSubmit}>
      <h3>{isEditing ? 'Edit Expense' : 'Add Expense'}</h3>
      {error && <div className="error-banner">{error}</div>}

      <div className="form-group">
        <label>Description *</label>
        <input className={`form-input ${descError ? 'form-input-error' : ''}`} type="text" value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => setTouched(prev => ({ ...prev, desc: true }))}
          placeholder="e.g. Tawang Roadside Momos"
          aria-invalid={!!descError} />
        {descError && <span className="field-error">{descError}</span>}
      </div>

      <div className="form-row-2col">
        <div className="form-group">
          <label>Paid by *</label>
          <select className={`form-select ${payerError ? 'form-input-error' : ''}`} value={payerId}
            onChange={(e) => setPayerId(e.target.value)}
            onBlur={() => setTouched(prev => ({ ...prev, payer: true }))}
            aria-invalid={!!payerError}>
            <option value="">Select payer</option>
            {participants.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {payerError && <span className="field-error">{payerError}</span>}
        </div>

        <div className="form-group">
          <label><Calendar size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />Date</label>
          <input className="form-input" type="date" value={expenseDate}
            onChange={(e) => setExpenseDate(e.target.value)} />
        </div>
      </div>

      <div className="form-group">
        <label>Split Type *</label>
        <div className="split-type-selector">
          {splitTypeConfig.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button"
              className={`split-type-btn ${splitType === key ? 'active' : ''}`}
              onClick={() => setSplitType(key)}>
              <Icon size={14} style={{ marginRight: '4px', verticalAlign: '-2px' }} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {splitType !== 'itemized' && (
        <div className="form-group">
          <label>Total Amount (₹) *</label>
          <input className="form-input" type="number" step="0.01" min="0.01" value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            placeholder="e.g. 400" />
        </div>
      )}

      {splitType === 'equal' && (
        <div className="split-info">
          <Users size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
          Splits equally among all {participants.length} participants
          {totalAmount && parseFloat(totalAmount) > 0 && (
            <span> — ₹{(parseFloat(totalAmount) / participants.length).toFixed(2)} each</span>
          )}
        </div>
      )}

      {splitType === 'subset' && (
        <div className="form-group">
          <label>Select participants who shared this expense *</label>
          <div className="participant-checkboxes">
            {participants.map(p => (
              <label key={p.id} className={`checkbox-chip ${selectedParticipants.includes(p.id) ? 'selected' : ''}`}>
                <input type="checkbox"
                  checked={selectedParticipants.includes(p.id)}
                  onChange={() => toggleParticipant(p.id)} />
                {p.name}
              </label>
            ))}
          </div>
          {selectedParticipants.length > 0 && totalAmount && parseFloat(totalAmount) > 0 && (
            <div className="split-info">
              ₹{(parseFloat(totalAmount) / selectedParticipants.length).toFixed(2)} each
              ({selectedParticipants.length} participant{selectedParticipants.length > 1 ? 's' : ''})
            </div>
          )}
        </div>
      )}

      {splitType === 'itemized' && (
        <div className="itemized-section">
          <label className="section-label"><ShoppingBag size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />Menu Items</label>
          {items.map((item, idx) => (
            <div key={idx} className="item-entry">
              <div className="item-header">
                <span className="item-number">Item {idx + 1}</span>
                {items.length > 1 && (
                  <button type="button" className="btn-icon" onClick={() => removeItem(idx)}>
                    <X size={16} />
                  </button>
                )}
              </div>
              <div className="form-row-3col">
                <div className="form-group">
                  <label>Item Name</label>
                  <input className="form-input" type="text" value={item.item_name}
                    onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                    placeholder="e.g. Thukpa" />
                </div>
                <div className="form-group">
                  <label>Base Price (₹)</label>
                  <input className="form-input" type="number" step="0.01" min="0.01"
                    value={item.base_amount}
                    onChange={(e) => updateItem(idx, 'base_amount', e.target.value)}
                    placeholder="e.g. 600" />
                </div>
                <div className="form-group">
                  <label><Percent size={12} style={{ verticalAlign: '-1px', marginRight: '3px' }} />GST %</label>
                  <input className="form-input" type="number" step="0.01" min="0" max="100"
                    value={item.tax_rate}
                    onChange={(e) => updateItem(idx, 'tax_rate', e.target.value)}
                    placeholder="e.g. 5" />
                </div>
              </div>
              {item.base_amount && parseFloat(item.base_amount) > 0 && (
                <div className="item-total">
                  Tax: ₹{(parseFloat(item.base_amount) * (parseFloat(item.tax_rate) || 0) / 100).toFixed(2)}
                  {' | '}Final: ₹{(parseFloat(item.base_amount) * (1 + (parseFloat(item.tax_rate) || 0) / 100)).toFixed(2)}
                </div>
              )}
              <div className="form-group">
                <label>Who had this item?</label>
                <div className="participant-checkboxes">
                  {participants.map(p => (
                    <label key={p.id}
                      className={`checkbox-chip ${item.participant_ids.includes(p.id) ? 'selected' : ''}`}>
                      <input type="checkbox"
                        checked={item.participant_ids.includes(p.id)}
                        onChange={() => toggleItemParticipant(idx, p.id)} />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-secondary" onClick={addItem}>
            <Plus size={14} style={{ marginRight: '4px' }} /> Add Item
          </button>
          <div className="itemized-total">
            <Receipt size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />
            Bill Total: ₹{computeItemizedTotal().toFixed(2)}
          </div>
        </div>
      )}

      <div className="coupon-section">
        <label className="section-label"><Tag size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />Coupon / Cashback (optional)</label>
        <div className="form-row-2col">
          <div className="form-group">
            <label>Coupon Code</label>
            <input className="form-input" type="text" value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="e.g. ARUNACHAL50" />
          </div>
          <div className="form-group">
            <label>Cashback Amount (₹)</label>
            <input className="form-input" type="number" step="0.01" min="0" value={cashbackAmount}
              onChange={(e) => setCashbackAmount(e.target.value)}
              placeholder="e.g. 50" />
          </div>
        </div>
        {cashbackAmount && parseFloat(cashbackAmount) > 0 && (
          <div className="cashback-info">
            Cashback ₹{parseFloat(cashbackAmount).toFixed(2)} applied
            {(() => {
              const total = splitType === 'itemized' ? computeItemizedTotal() : parseFloat(totalAmount) || 0;
              if (total > 0) {
                const effective = total - parseFloat(cashbackAmount);
                return effective > 0
                  ? ` — Effective amount: ₹${effective.toFixed(2)}`
                  : ' — Cashback must be less than total';
              }
              return '';
            })()}
          </div>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : isEditing ? (
            <><Save size={14} style={{ marginRight: '4px' }} /> Update Expense</>
          ) : (
            <><Plus size={14} style={{ marginRight: '4px' }} /> Add Expense</>
          )}
        </button>
        {isEditing && (
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            <X size={14} style={{ marginRight: '4px' }} /> Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ExpenseForm;
