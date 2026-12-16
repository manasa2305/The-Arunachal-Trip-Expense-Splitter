import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';

const COLORS = ['#6C3CE1', '#24A879', '#E5A630', '#E45B70', '#8B5CF6', '#0891B2', '#D946EF', '#059669'];

function formatTooltipValue(value) {
  return `₹${(value / 100).toFixed(2)}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="chart-tooltip-value" style={{ color: entry.color }}>
          {entry.name}: ₹{(entry.value / 100).toFixed(2)}
        </p>
      ))}
    </div>
  );
}

function PieTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-label">{entry.name}</p>
      <p className="chart-tooltip-value" style={{ color: entry.payload.fill }}>
        ₹{(entry.value / 100).toFixed(2)}
      </p>
    </div>
  );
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

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridColor = isDark ? '#2E2B40' : '#EAE6F5';
  const tickColor = isDark ? '#85829B' : undefined;

  return (
    <div className="balance-charts">
      <div className="chart-card card">
        <h4><BarChart3 size={16} style={{ verticalAlign: '-3px', marginRight: '6px', color: 'var(--color-primary)' }} />Paid vs Actual Share</h4>
        <p className="chart-subtitle">How much each person paid compared to their fair share</p>
        <div className="chart-wrapper">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={barData} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="name" tick={{ fontSize: 13, fill: tickColor }} />
              <YAxis tickFormatter={(v) => `₹${v / 100}`} tick={{ fontSize: 12, fill: tickColor }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="Paid" fill="#6C3CE1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Share" fill="#85829B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {expenseData.length > 1 && (
        <div className="chart-card card">
          <h4><PieChartIcon size={16} style={{ verticalAlign: '-3px', marginRight: '6px', color: 'var(--color-primary)' }} />Expense Breakdown</h4>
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
                <Tooltip content={<PieTooltip />} />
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
