import React from 'react';

export interface LinePoint {
  label: string;
  value: number;
}

interface LineChartProps {
  data: LinePoint[];
  format?: (v: number) => string;
  color?: string; // cor da linha (hex)
  emptyLabel?: string;
}

/** Gráfico de linha em SVG, responsivo, sem dependências externas. */
export function LineChart({ data, format = (v) => String(v), color = '#2563eb', emptyLabel = 'Sem dados no período.' }: LineChartProps) {
  const W = 640;
  const H = 240;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return <p className="text-sm text-slate-400 py-12 text-center">{emptyLabel}</p>;
  }

  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length;
  const x = (i: number) => padL + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (v: number) => padT + innerH - (v / max) * innerH;

  const linePts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const areaPts = `${padL},${padT + innerH} ${linePts} ${x(n - 1)},${padT + innerH}`;

  // Mostra no máximo ~6 rótulos no eixo X para não poluir.
  const step = Math.max(1, Math.ceil(n / 6));
  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="none" role="img">
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Grades + rótulos do eixo Y */}
      {gridLines.map((g) => {
        const gy = padT + innerH - g * innerH;
        return (
          <g key={g}>
            <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#e2e8f0" strokeWidth="1" />
            <text x={padL - 8} y={gy + 4} textAnchor="end" fontSize="11" fill="#94a3b8">
              {format(Math.round(max * g))}
            </text>
          </g>
        );
      })}

      {/* Área e linha */}
      <polygon points={areaPts} fill="url(#lineFill)" />
      <polyline points={linePts} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

      {/* Pontos */}
      {data.map((d, i) => (
        <circle key={i} cx={x(i)} cy={y(d.value)} r="3" fill="#fff" stroke={color} strokeWidth="2" />
      ))}

      {/* Rótulos do eixo X */}
      {data.map((d, i) =>
        i % step === 0 || i === n - 1 ? (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#94a3b8">
            {d.label}
          </text>
        ) : null,
      )}
    </svg>
  );
}
