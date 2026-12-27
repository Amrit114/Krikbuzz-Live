import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

/**
 * Combined runs-per-over bars and cumulative score line derived from real over summaries.
 */
export default function MomentumChart({ overSummaries = [], teamShort = '', height = 230 }) {
  if (!Array.isArray(overSummaries) || overSummaries.length === 0) {
    return null;
  }

  const data = overSummaries.map((o) => ({
    label: `Ov ${o.overNumber}`,
    Runs: Number(o.runs ?? 0),
    Cumulative: Number(o.cumulativeRuns ?? 0),
  }));

  const tooltipStyle = {
    backgroundColor: '#0D1424',
    borderColor: '#23334B',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#F5F7FC',
  };

  return (
    <div className="rounded-xl border border-[#223044] bg-[#151E2B] p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#35D0A0]">
          Momentum {teamShort ? `— ${teamShort}` : ''}
        </h3>
        <span className="rounded border border-[#223044] bg-[#101722] px-2 py-0.5 text-[10px] font-medium text-[#687386]">
          Live Ball Data
        </span>
      </div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1E2A3B" />
            <XAxis dataKey="label" tick={{ fill: '#9BAAC0', fontSize: 10 }} axisLine={{ stroke: '#23334B' }} />
            <YAxis yAxisId="left" tick={{ fill: '#9BAAC0', fontSize: 10 }} axisLine={{ stroke: '#23334B' }} />
            <YAxis yAxisId="right" orientation="right" tick={{ fill: '#45B8E8', fontSize: 10 }} axisLine={{ stroke: '#23334B' }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '10px', color: '#9BAAC0' }} />
            <Bar yAxisId="left" dataKey="Runs" fill="#B6F23A" radius={[4, 4, 0, 0]} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="Cumulative"
              stroke="#45B8E8"
              strokeWidth={2.2}
              dot={{ r: 2.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
