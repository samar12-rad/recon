import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = { low: '#12805c', medium: '#92620a', high: '#c0362c' };

export function SeverityPie({ data }) {
  const rows = (data ?? []).filter((d) => d.count > 0);
  if (rows.length === 0) return <div className="empty-state" style={{ padding: 20 }}>No open mismatches</div>;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie data={rows} dataKey="count" nameKey="severity" innerRadius={55} outerRadius={85} paddingAngle={3}>
          {rows.map((r) => <Cell key={r.severity} fill={COLORS[r.severity] || '#999'} />)}
        </Pie>
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
