import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';

const COLORS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#be185d', '#65a30d'];

function formatTooltipValue(value) {
  return `₹${(value / 100).toFixed(2)}`;
}

function PieLegend({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="pie-legend">
      {data.map((entry, idx) => (
        <div key={idx} className="pie-legend-item">
          <span className="pie-legend-color" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
          <span className="pie-legend-label">{entry.name}</span>
          <span className="pie-legend-pct">{((entry.value / total) * 100).toFixed(0)}%</span>
          <span className="pie-legend-value">₹{(entry.value / 100).toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

function BalanceCharts({ balances, expenses }) {
  if (!balances || balances.length === 0) return null;

  const barData = balances.map(b => ({
    name: b.participant_name,
    Paid: b.total_paid_paise,
    Share: b.total_share_paise,
  }));

  const expenseData = expenses
    .filter(e => e.total_amount_paise > 0)
    .map(e => ({
      name: e.description,
      value: e.total_amount_paise,
    }));

  return (
    <div className="balance-charts">
      <div className="chart-card card">
        <h4>Paid vs Actual Share</h4>
        <p className="chart-subtitle">How much each person paid compared to their fair share</p>
        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 13 }} />
              <YAxis tickFormatter={(v) => `₹${v / 100}`} tick={{ fontSize: 12 }} />
              <Tooltip formatter={formatTooltipValue} />
              <Legend />
              <Bar dataKey="Paid" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Share" fill="#64748b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {expenseData.length > 1 && (
        <div className="chart-card card">
          <h4>Expense Breakdown</h4>
          <p className="chart-subtitle">How the total trip cost is distributed across expenses</p>
          <div className="chart-wrapper pie-chart-wrapper">
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={expenseData}
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  innerRadius={48}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                  labelLine={{ strokeWidth: 1 }}
                >
                  {expenseData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={formatTooltipValue} />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={expenseData} />
          </div>
        </div>
      )}
    </div>
  );
}

export default BalanceCharts;
