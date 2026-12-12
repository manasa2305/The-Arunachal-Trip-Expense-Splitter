import { formatRupees } from '../utils/format';

function BalanceDashboard({ balanceData }) {
  if (!balanceData) return null;

  const { total_expense_paise, expense_count, balances } = balanceData;

  return (
    <div className="balance-dashboard">
      <h3>Balance Dashboard</h3>

      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value">{formatRupees(total_expense_paise)}</div>
          <div className="stat-label">Total Trip Cost</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{expense_count}</div>
          <div className="stat-label">Expenses</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{balances.length}</div>
          <div className="stat-label">Participants</div>
        </div>
      </div>

      <div className="balance-table-wrapper">
        <table className="balance-table">
          <thead>
            <tr>
              <th>Friend</th>
              <th className="text-right">Paid</th>
              <th className="text-right">Actual Share</th>
              <th className="text-right">Net Balance</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {balances.map(b => (
              <tr key={b.participant_id}>
                <td className="balance-name">{b.participant_name}</td>
                <td className="text-right">{formatRupees(b.total_paid_paise)}</td>
                <td className="text-right">{formatRupees(b.total_share_paise)}</td>
                <td className={`text-right balance-amount ${b.net_balance_paise > 0 ? 'positive' : b.net_balance_paise < 0 ? 'negative' : ''}`}>
                  {b.net_balance_paise > 0 ? '+' : ''}{formatRupees(b.net_balance_paise)}
                </td>
                <td>
                  <span className={`badge ${b.status === 'gets_back' ? 'badge-positive' : b.status === 'owes' ? 'badge-negative' : 'badge-neutral'}`}>
                    {b.status === 'gets_back'
                      ? `Gets back ${formatRupees(b.net_balance_paise)}`
                      : b.status === 'owes'
                      ? `Owes ${formatRupees(Math.abs(b.net_balance_paise))}`
                      : 'Settled'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BalanceDashboard;
