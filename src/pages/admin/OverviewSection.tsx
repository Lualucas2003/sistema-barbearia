import React, { useMemo, useState } from 'react';
import {
  Users,
  Scissors,
  DollarSign,
  TrendingUp,
  Layers,
  XCircle,
  Award,
  Star,
  Building2,
  ArrowRight,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { getAnalytics, PERIODS, type Period } from '../../data/central';
import { BarChart } from './BarChart';

const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function OverviewSection({ onGoToUnits }: { onGoToUnits: () => void }) {
  const { units } = usePlatform();
  const [unitId, setUnitId] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('mensal');

  const a = useMemo(() => getAnalytics(units, unitId, period), [units, unitId, period]);
  const filtered = unitId !== null;

  const cards = [
    { label: 'Clientes', value: a.uniqueClients, hint: a.periodLabel, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Serviços realizados', value: a.totalServices, hint: a.periodLabel, icon: Scissors, color: 'text-red-600 bg-red-50' },
    { label: 'Receita', value: brl(a.revenue), hint: a.periodLabel, icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Ticket médio', value: brl(a.avgTicket), hint: 'por atendimento', icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
    { label: 'Serviços / atendimento', value: a.avgServicesPerAppointment.toFixed(1), hint: 'média', icon: Layers, color: 'text-amber-600 bg-amber-50' },
    { label: 'Taxa de cancelamento', value: `${a.cancelRate.toFixed(1)}%`, hint: a.periodLabel, icon: XCircle, color: 'text-rose-600 bg-rose-50' },
    { label: 'Serviço destaque', value: a.topService?.label ?? '—', hint: a.topService ? `${a.topService.value} feitos` : 'sem dados', icon: Star, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Profissional destaque', value: a.topBarber?.label ?? '—', hint: a.topBarber ? `${a.topBarber.value} serviços` : 'sem dados', icon: Award, color: 'text-teal-600 bg-teal-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Barra de filtros */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col sm:flex-row gap-4 sm:items-end">
        <label className="flex-1">
          <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Unidade</span>
          <select
            value={unitId ?? ''}
            onChange={(e) => setUnitId(e.target.value || null)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          >
            <option value="">Todas as unidades</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </label>
        <label className="flex-1">
          <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Período</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          >
            {PERIODS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </label>
        <div className="text-xs text-slate-400 sm:pb-2.5">
          Exibindo <strong className="text-slate-600">{a.scopeLabel}</strong> · <strong className="text-slate-600">{a.periodLabel}</strong>
        </div>
      </div>

      {/* Indicadores estratégicos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-display font-bold text-slate-900 leading-tight truncate" title={String(c.value)}>{c.value}</div>
              <div className="text-xs text-slate-500 mt-1">{c.label}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{c.hint}</div>
            </div>
          );
        })}
      </div>

      {/* Gráficos */}
      <div className={`grid gap-6 ${filtered ? 'lg:grid-cols-1' : 'lg:grid-cols-2'}`}>
        {/* Serviços por tipo — destaque quando filtra por unidade */}
        <ChartCard
          title="Serviços feitos por tipo"
          subtitle={filtered ? a.scopeLabel : 'Toda a rede'}
        >
          <BarChart data={a.servicesByType} color="bg-blue-600" />
        </ChartCard>

        {/* Serviços por unidade — só faz sentido com "Todas" */}
        {!filtered && (
          <ChartCard title="Serviços feitos por unidade" subtitle="Comparativo entre unidades">
            <BarChart data={a.servicesByUnit} color="bg-red-500" />
          </ChartCard>
        )}

        {/* Receita por unidade */}
        {!filtered && (
          <ChartCard title="Receita por unidade" subtitle={a.periodLabel}>
            <BarChart data={a.revenueByUnit} color="bg-emerald-500" format={brl} />
          </ChartCard>
        )}
      </div>

      {units.length === 0 && (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-slate-500">
          <Building2 className="w-9 h-9 mx-auto mb-3 text-slate-300" />
          Nenhuma unidade cadastrada.{' '}
          <button onClick={onGoToUnits} className="text-blue-600 font-medium inline-flex items-center gap-1">
            Criar a primeira <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
