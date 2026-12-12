import { formatRupees, formatDate } from '../utils/format';

function ExpenseList({ expenses, onEdit, onDelete }) {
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

  return (
    <div className="expense-list">
      <h3>Expenses ({expenses.length})</h3>
      {expenses.map(expense => (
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
              <summary>View itemized breakdown</summary>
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
            <button className="btn btn-secondary btn-sm" onClick={() => onEdit(expense)}>Edit</button>
            <button className="btn btn-danger btn-sm" onClick={() => onDelete(expense.id)}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default ExpenseList;
