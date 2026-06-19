import React from 'react';
import { motion } from 'motion/react';
import type { BarDatum } from '../../data/central';

interface BarChartProps {
  data: BarDatum[];
  /** Formata o valor exibido na ponta da barra. */
  format?: (v: number) => string;
  color?: string; // classe tailwind de bg
  emptyLabel?: string;
}

/** Gráfico de barras horizontais, sem dependências externas. */
export function BarChart({ data, format = (v) => String(v), color = 'bg-blue-600', emptyLabel = 'Sem dados no período.' }: BarChartProps) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const visible = data.filter((d) => d.value > 0);

  if (visible.length === 0) {
    return <p className="text-sm text-slate-400 py-8 text-center">{emptyLabel}</p>;
  }

  return (
    <div className="space-y-3">
      {visible.map((d, i) => (
        <div key={d.label} className="flex items-center gap-3">
          <div className="w-28 sm:w-36 shrink-0 text-sm text-slate-600 truncate text-right" title={d.label}>
            {d.label}
          </div>
          <div className="flex-1 bg-slate-100 rounded-md h-7 relative overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(d.value / max) * 100}%` }}
              transition={{ duration: 0.5, delay: i * 0.04, ease: 'easeOut' }}
              className={`h-full ${color} rounded-md min-w-[2px]`}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-700">
              {format(d.value)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
