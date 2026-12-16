import { useState } from 'react';
import { formatRupees, formatDate } from '../utils/format';
import { Pencil, Trash2, Receipt, Tag } from 'lucide-react';

function ExpenseList({ expenses, onEdit, onDelete }) {
  const [sortBy, setSortBy] = useState('date-desc');

  if (expenses.length === 0) {
    return (
      <div className="card">
        <h3>Expenses</h3>
        <div className="empty-state-sm">
          <p>No expenses recorded yet.</p>
        </div>
      </div>
    );
  }

  const splitTypeLabel = {
    equal: 'Equal Split',
    subset: 'Subset Split',
    itemized: 'Itemized Bill',
  };

  const sorted = [...expenses].sort((a, b) => {
    switch (sortBy) {
      case 'date-asc': return new Date(a.expense_date) - new Date(b.expense_date);
      case 'date-desc': return new Date(b.expense_date) - new Date(a.expense_date);
      case 'amount-asc': return a.total_amount_paise - b.total_amount_paise;
      case 'amount-desc': return b.total_amount_paise - a.total_amount_paise;
      case 'name': return a.description.localeCompare(b.description);
      default: return 0;
    }
  });

  return (
    <div className="expense-list">
      <div className="expense-list-header">
        <h3>Expenses ({expenses.length})</h3>
        {expenses.length > 1 && (
          <select className="form-select sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date-desc">Newest first</option>
            <option value="date-asc">Oldest first</option>
            <option value="amount-desc">Highest amount</option>
            <option value="amount-asc">Lowest amount</option>
            <option value="name">Name A-Z</option>
          </select>
        )}
      </div>
      {sorted.map(expense => (
        <div key={expense.id} className="expense-card card">
          <div className="expense-header">
            <div>
              <h4 className="expense-title">{expense.description}</h4>
              <div className="expense-meta">
                <span className="badge badge-neutral">{splitTypeLabel[expense.split_type]}</span>
                <span className="expense-date">{formatDate(expense.expense_date)}</span>
              </div>
            </div>
            <div className="expense-amount">
              {formatRupees(expense.total_amount_paise)}
            </div>
          </div>

          <div className="expense-payer">
            Paid by <strong>{expense.payer_name}</strong>
          </div>

          {expense.cashback_paise > 0 && (
            <div className="coupon-badge">
              {expense.coupon_code && <span className="badge badge-coupon"><Tag size={11} style={{ verticalAlign: '-1px', marginRight: '3px' }} />{expense.coupon_code}</span>}
              <span className="cashback-tag">Cashback: {formatRupees(expense.cashback_paise)}</span>
              <span className="effective-tag">Effective: {formatRupees(expense.total_amount_paise - expense.cashback_paise)}</span>
            </div>
          )}

          <div className="expense-shares-grid">
            {expense.shares
              .filter(s => s.share_amount_paise > 0)
              .map(share => (
                <div key={share.participant_id} className="share-item">
                  <span className="share-name">{share.participant_name}</span>
                  <span className="share-amount">{formatRupees(share.share_amount_paise)}</span>
                </div>
              ))}
          </div>

          {expense.split_type === 'itemized' && expense.items && (
            <details className="itemized-details">
              <summary><Receipt size={13} style={{ verticalAlign: '-2px', marginRight: '4px' }} />View itemized breakdown</summary>
              <div className="items-breakdown">
                {expense.items.map(item => (
                  <div key={item.id} className="item-breakdown-row">
                    <div className="item-info">
                      <span className="item-name">{item.item_name}</span>
                      <span className="item-price">
                        ₹{(item.base_amount_paise / 100).toFixed(2)}
                        {parseFloat(item.tax_rate) > 0 && ` + ${item.tax_rate}% GST`}
                        {' = '}{formatRupees(item.final_amount_paise)}
                      </span>
                    </div>
                    <div className="item-participants-list">
                      {item.participants.map(p => (
                        <span key={p.participant_id} className="item-participant-chip">
                          {p.participant_name}: {formatRupees(p.share_amount_paise)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          )}

          <div className="expense-actions">
            <button className="btn btn-secondary btn-sm" onClick={() => onEdit(expense)}>
              <Pencil size={13} /> Edit
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => onDelete(expense.id)}>
              <Trash2 size={13} /> Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ExpenseList;
