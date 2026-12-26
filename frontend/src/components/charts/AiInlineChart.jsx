import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

const COLORS = ['#B6F23A', '#35D0A0', '#FFB84D', '#FF5263'];

export default function AiInlineChart({ chart, height = 210 }) {
  if (!chart || !Array.isArray(chart.data) || chart.data.length === 0) {
    return null;
  }

  const series = Array.isArray(chart.series) && chart.series.length > 0 ? chart.series : [];
  const type = chart.chartType;

  const tooltipStyle = {
    backgroundColor: '#101722',
    borderColor: '#223044',
    borderRadius: '8px',
    fontSize: '12px',
    color: '#F5F7FA',
  };

  return (
    <div className="rounded-xl border border-[#223044] bg-[#101722] p-3.5">
      {chart.title && (
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#35D0A0]">
            {chart.title}
          </h4>
          <span className="rounded border border-[#223044] bg-[#151E2B] px-2 py-0.5 text-[10px] font-medium text-[#687386]">
            Verified DB Data
          </span>
        </div>
      )}
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          {type === 'run_rate_line' ? (
            <LineChart data={chart.data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2A3B" />
              <XAxis dataKey="label" tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <YAxis tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <Tooltip contentStyle={tooltipStyle} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', color: '#98A3B3' }} />}
              {series.map((key, idx) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth={2.25}
                  dot={{ r: 2.5 }}
                  activeDot={{ r: 4.5 }}
                />
              ))}
            </LineChart>
          ) : type === 'worm_area' ? (
            <AreaChart data={chart.data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2A3B" />
              <XAxis dataKey="label" tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <YAxis tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <Tooltip contentStyle={tooltipStyle} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', color: '#98A3B3' }} />}
              {series.map((key, idx) => (
                <Area
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={COLORS[idx % COLORS.length]}
                  fill={COLORS[idx % COLORS.length]}
                  fillOpacity={0.1}
                  strokeWidth={2.25}
                />
              ))}
            </AreaChart>
          ) : (
            <BarChart data={chart.data} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E2A3B" />
              <XAxis dataKey="label" tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <YAxis tick={{ fill: '#98A3B3', fontSize: 11 }} axisLine={{ stroke: '#223044' }} />
              <Tooltip contentStyle={tooltipStyle} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: '11px', color: '#98A3B3' }} />}
              {series.map((key, idx) => (
                <Bar
                  key={key}
                  dataKey={key}
                  fill={COLORS[idx % COLORS.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
