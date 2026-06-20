import React, { useMemo, useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useCurrentUnit } from '../context/UnitContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { DollarSign, Scissors, TrendingUp, Users, Layers } from 'lucide-react';
import { format, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval, startOfWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { PERIODS, periodStartStr, type Period } from '../data/central';
import { getTheme, shadeScale, chartTones } from '../data/themes';
import { LineChart } from '../components/LineChart';
import { DonutChart } from '../components/DonutChart';

const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function DashboardPage() {
  const { appointments, services, barbers } = useBarberState();
  const currentUnit = useCurrentUnit();
  const dark = !!currentUnit?.themeDark;
  const scale = shadeScale(getTheme(currentUnit?.themeId).primary, dark);
  const tones = chartTones(getTheme(currentUnit?.themeId).primary, dark);

  const { viewAll, barberId: myBarberId } = useUnitAuth();
  const [period, setPeriod] = useState<Period>('mensal');
  // Barbeiro vê somente os próprios clientes (filtro travado).
  const [barberFilter, setBarberFilter] = useState('');
  const barberId = viewAll ? barberFilter : myBarberId ?? '';
  const [serviceId, setServiceId] = useState('');

  const startStr = useMemo(
    () => periodStartStr(PERIODS.find((p) => p.key === period)?.days ?? 30),
    [period],
  );

  // Aplica os filtros (período, profissional, serviço); ignora cancelados.
  const filtered = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status !== 'cancelled' &&
          a.date >= startStr &&
          (!barberId || a.barberId === barberId) &&
          (!serviceId || a.serviceIds.includes(serviceId)),
      ),
    [appointments, startStr, barberId, serviceId],
  );

  const revenue = filtered.reduce((sum, a) => sum + a.price, 0);
  const cuts = filtered.length;
  const totalServices = filtered.reduce((sum, a) => sum + a.serviceIds.length, 0);
  const uniqueClients = new Set(filtered.map((a) => a.clientName.trim().toLowerCase())).size;

  // Série temporal do faturamento (dia/semana/mês conforme o período).
  const series = useMemo(() => {
    const start = new Date(startStr + 'T00:00:00');
    const end = new Date();
    end.setHours(0, 0, 0, 0);
    const days = PERIODS.find((p) => p.key === period)?.days ?? 30;
    const gran: 'day' | 'week' | 'month' = days <= 31 ? 'day' : days <= 120 ? 'week' : 'month';

    const keyOf = (d: Date) =>
      gran === 'day'
        ? format(d, 'yyyy-MM-dd')
        : gran === 'week'
          ? format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd')
          : format(d, 'yyyy-MM');

    let buckets: { key: string; label: string }[];
    if (gran === 'day') {
      buckets = eachDayOfInterval({ start, end }).map((d) => ({ key: format(d, 'yyyy-MM-dd'), label: format(d, 'dd/MM') }));
    } else if (gran === 'week') {
      buckets = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 }).map((d) => ({
        key: format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
        label: format(d, 'dd/MM'),
      }));
    } else {
      buckets = eachMonthOfInterval({ start, end }).map((d) => ({ key: format(d, 'yyyy-MM'), label: format(d, 'MMM/yy', { locale: ptBR }) }));
    }

    const map = new Map(buckets.map((b) => [b.key, 0]));
    for (const a of filtered) {
      const k = keyOf(new Date(a.date + 'T00:00:00'));
      if (map.has(k)) map.set(k, (map.get(k) ?? 0) + a.price);
    }
    return buckets.map((b) => ({ label: b.label, value: map.get(b.key) ?? 0 }));
  }, [filtered, startStr, period]);

  // Rosca: serviços por tipo (contagem).
  const servicesDonut = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of filtered)
      for (const id of a.serviceIds) {
        const name = services.find((s) => s.id === id)?.name ?? 'Outro';
        m.set(name, (m.get(name) ?? 0) + 1);
      }
    const arr = [...m.entries()].sort((a, b) => b[1] - a[1]);
    const top = arr.slice(0, 7);
    const rest = arr.slice(7);
    const segs = top.map(([label, value], i) => ({ label, value, color: tones[i % tones.length] }));
    if (rest.length) segs.push({ label: 'Outros', value: rest.reduce((s, [, v]) => s + v, 0), color: '#94a3b8' });
    return segs;
  }, [filtered, services, tones]);

  // Rosca: receita por profissional.
  const barberDonut = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of filtered) {
      const name = barbers.find((b) => b.id === a.barberId)?.name ?? '—';
      m.set(name, (m.get(name) ?? 0) + a.price);
    }
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({ label, value, color: tones[i % tones.length] }));
  }, [filtered, barbers, tones]);

  // Cada card recebe um tom diferente da cor do tema, para diferenciar as áreas.
  const cards = [
    { label: 'Receita', value: brl(revenue), icon: DollarSign, tone: scale[600] },
    { label: 'Atendimentos', value: cuts, icon: Scissors, tone: scale[500] },
    { label: 'Ticket médio', value: brl(cuts > 0 ? revenue / cuts : 0), icon: TrendingUp, tone: scale[700] },
    { label: 'Serviços realizados', value: totalServices, icon: Layers, tone: scale[400] },
    { label: 'Clientes únicos', value: uniqueClients, icon: Users, tone: scale[800] },
  ];

  const selectCls = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight">Dashboard</h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Visão geral do negócio e faturamento.</p>
      </header>

      {/* Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 mb-6 grid sm:grid-cols-3 gap-4">
        <label>
          <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Período</span>
          <select value={period} onChange={(e) => setPeriod(e.target.value as Period)} className={selectCls}>
            {PERIODS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Profissional</span>
          {viewAll ? (
            <select value={barberFilter} onChange={(e) => setBarberFilter(e.target.value)} className={selectCls}>
              <option value="">Todos</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          ) : (
            <div className={`${selectCls} text-slate-500`}>{barbers.find((b) => b.id === myBarberId)?.name ?? 'Você'}</div>
          )}
        </label>
        <label>
          <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Serviço</span>
          <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} className={selectCls}>
            <option value="">Todos</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3 text-white" style={{ background: c.tone }}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-display font-bold text-slate-900 leading-tight truncate" title={String(c.value)}>{c.value}</div>
              <div className="text-xs text-slate-500 mt-1">{c.label}</div>
            </div>
          );
        })}
      </div>

      {/* Gráfico de linha: faturamento */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Faturamento no período</h2>
          <p className="text-xs text-slate-400 mt-0.5">Evolução da receita ao longo do tempo</p>
        </div>
        <div className="p-5">
          <LineChart data={series} color={scale[600]} format={(v) => brl(v)} />
        </div>
      </section>

      {/* Gráficos de rosca */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Serviços por tipo</h2>
            <p className="text-xs text-slate-400 mt-0.5">Distribuição por quantidade</p>
          </div>
          <div className="p-5">
            <DonutChart data={servicesDonut} centerLabel="serviços" />
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Receita por profissional</h2>
            <p className="text-xs text-slate-400 mt-0.5">Participação no faturamento</p>
          </div>
          <div className="p-5">
            <DonutChart data={barberDonut} format={(v) => brl(v)} centerLabel="total" />
          </div>
        </section>
      </div>

      <section>
        <div className="mb-4 flex justify-between items-end border-b border-slate-200 pb-4">
          <h2 className="text-xl font-semibold text-slate-900">Agendamentos no período</h2>
          <span className="text-sm text-slate-400">{filtered.length} resultado(s)</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead className="hidden sm:table-header-group">
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Cliente</th>
                <th className="py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Profissional</th>
                <th className="py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider">Data/Hora</th>
                <th className="py-3 px-4 text-xs font-medium text-slate-500 uppercase tracking-wider text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice().reverse().map((app) => (
                <tr key={app.id} className="block sm:table-row border-b border-slate-100 hover:bg-slate-50 transition-colors p-4 sm:p-0">
                  <td className="block sm:table-cell py-1 sm:py-4 sm:px-4">
                    <div className="font-medium text-slate-900">{app.clientName}</div>
                    <div className="text-xs text-slate-500">
                      {app.serviceIds.map((id) => services.find((s) => s.id === id)?.name).filter(Boolean).join(', ')}
                    </div>
                  </td>
                  <td className="block sm:table-cell py-1 sm:py-4 sm:px-4 text-sm text-slate-600">
                    {barbers.find((b) => b.id === app.barberId)?.name ?? '—'}
                  </td>
                  <td className="block sm:table-cell py-1 sm:py-4 sm:px-4 text-sm text-slate-600">
                    <div>
                      {format(new Date(app.date + 'T00:00:00'), 'dd/MM/yyyy')}{' '}
                      <span className="sm:hidden ml-2 text-red-600 font-bold">{app.time}</span>
                    </div>
                    <div className="hidden sm:block text-xs text-slate-500">{app.time}</div>
                  </td>
                  <td className="block sm:table-cell py-1 sm:py-4 sm:px-4 text-sm font-bold text-blue-600 sm:text-right mt-2 sm:mt-0">
                    {brl(app.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="p-8 text-center text-slate-500">Nenhum agendamento com os filtros selecionados.</div>
          )}
        </div>
      </section>
    </div>
  );
}
