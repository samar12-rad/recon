import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { dateFmt } from '../utils/format.js';

export function TrendChart({ data }) {
  const rows = (data ?? []).map((d) => ({ ...d, day: dateFmt(d.day) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={rows} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="exact" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#12805c" stopOpacity={0.35} /><stop offset="95%" stopColor="#12805c" stopOpacity={0} /></linearGradient>
          <linearGradient id="partial" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#92620a" stopOpacity={0.35} /><stop offset="95%" stopColor="#92620a" stopOpacity={0} /></linearGradient>
          <linearGradient id="unmatched" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c0362c" stopOpacity={0.35} /><stop offset="95%" stopColor="#c0362c" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
        <XAxis dataKey="day" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="exact" name="Exact match" stroke="#12805c" fill="url(#exact)" strokeWidth={2} />
        <Area type="monotone" dataKey="partial" name="Mismatch" stroke="#92620a" fill="url(#partial)" strokeWidth={2} />
        <Area type="monotone" dataKey="unmatched" name="Unmatched" stroke="#c0362c" fill="url(#unmatched)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
