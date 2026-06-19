import React from 'react';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  data: DonutSegment[];
  format?: (v: number) => string;
  centerLabel?: string;
  emptyLabel?: string;
}

/** Paleta padrão para gráficos. */
export const CHART_COLORS = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];

/** Gráfico de rosca (donut) em SVG, com legenda. */
export function DonutChart({ data, format = (v) => String(v), centerLabel, emptyLabel = 'Sem dados no período.' }: DonutChartProps) {
  const segments = data.filter((d) => d.value > 0);
  const total = segments.reduce((s, d) => s + d.value, 0);

  if (total === 0) {
    return <p className="text-sm text-slate-400 py-12 text-center">{emptyLabel}</p>;
  }

  const size = 160;
  const stroke = 26;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;

  let acc = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-40 h-40 shrink-0" role="img">
        <g transform={`rotate(-90 ${cx} ${cy})`}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
          {segments.map((d, i) => {
            const len = (d.value / total) * c;
            const circle = (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={d.color}
                strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-acc}
              />
            );
            acc += len;
            return circle;
          })}
        </g>
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
          {format(total)}
        </text>
        {centerLabel && (
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize="11" fill="#94a3b8">
            {centerLabel}
          </text>
        )}
      </svg>

      <ul className="flex-1 w-full space-y-2">
        {segments.map((d, i) => (
          <li key={i} className="flex items-center gap-2 text-sm">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: d.color }} />
            <span className="text-slate-600 truncate flex-1">{d.label}</span>
            <span className="text-slate-400 text-xs">{Math.round((d.value / total) * 100)}%</span>
            <span className="font-semibold text-slate-900 w-20 text-right">{format(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
