import { formatRupees } from '../utils/format';
import { Wallet, Receipt, Users, TrendingUp, TrendingDown, CheckCircle } from 'lucide-react';

function BalanceDashboard({ balanceData }) {
  if (!balanceData) return null;

  const { total_expense_paise, expense_count, balances } = balanceData;

  const statCards = [
    { icon: Wallet, label: 'Total Trip Cost', value: formatRupees(total_expense_paise), color: '#6C3CE1' },
    { icon: Receipt, label: 'Expenses', value: expense_count, color: '#24A879' },
    { icon: Users, label: 'Participants', value: balances.length, color: '#E5A630' },
  ];

  function statusIcon(status) {
    if (status === 'gets_back') return <TrendingUp size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />;
    if (status === 'owes') return <TrendingDown size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />;
    return <CheckCircle size={14} style={{ verticalAlign: '-2px', marginRight: '4px' }} />;
  }

  return (
    <div className="balance-dashboard">
      <h3>Balance Dashboard</h3>

      <div className="stats-row">
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon" style={{ background: `${color}14`, color }}>
              <Icon size={20} />
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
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
                    {statusIcon(b.status)}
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
