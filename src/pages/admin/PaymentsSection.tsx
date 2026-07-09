import React, { useMemo } from 'react';
import { CheckCircle2, DollarSign, Building2, AlertTriangle, QrCode, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { usePlatform } from '../../context/PlatformContext';
import { getPaymentsHistory } from '../../data/central';
import { brl, defaultBilling, effectiveMonthly } from '../../data/billing';

const monthRef = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

/** Histórico de pagamentos de mensalidade feitos pelas unidades. */
export function PaymentsSection() {
  const { units, automationsTotal, moduleAddonsTotal, conditionsTotal } = usePlatform();
  const payments = useMemo(() => getPaymentsHistory(units), [units]);

  const currentRef = monthRef(new Date());
  const totalReceived = payments.reduce((s, p) => s + p.amount, 0);
  const receivedThisMonth = payments.filter((p) => p.monthRef === currentRef).reduce((s, p) => s + p.amount, 0);

  // Status de cada unidade no mês atual (pagou ou não) + valor esperado.
  const unitStatus = units.map((u) => {
    const paid = payments.some((p) => p.unitId === u.id && p.monthRef === currentRef);
    const due = effectiveMonthly(u.billing ?? defaultBilling(), automationsTotal(u) + moduleAddonsTotal(u) + conditionsTotal(u));
    return { unit: u, paid, due };
  });
  const pendentes = unitStatus.filter((s) => !s.paid).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Recebido (total)" value={brl(totalReceived)} icon={DollarSign} color="text-emerald-600 bg-emerald-50" />
        <Kpi label={`Recebido em ${currentRef}`} value={brl(receivedThisMonth)} icon={CheckCircle2} color="text-blue-600 bg-blue-50" />
        <Kpi label="Pagamentos" value={String(payments.length)} icon={QrCode} color="text-purple-600 bg-purple-50" />
        <Kpi label="Unidades pendentes" value={String(pendentes)} icon={AlertTriangle} color="text-amber-600 bg-amber-50" />
      </div>

      {/* Status do mês por unidade */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Situação do mês ({currentRef})</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {unitStatus.map(({ unit, paid, due }) => (
            <div key={unit.id} className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 bg-slate-100 text-slate-500 rounded-lg flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 truncate">{unit.name}</div>
                  <div className="text-xs text-slate-500">{brl(due)} / mês</div>
                </div>
              </div>
              {paid ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Pago
                </span>
              ) : (
                <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">Pendente</span>
              )}
            </div>
          ))}
          {units.length === 0 && <p className="p-6 text-sm text-slate-500">Nenhuma unidade cadastrada.</p>}
        </div>
      </section>

      {/* Histórico completo */}
      <section className="@container bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Histórico de pagamentos</h2>
        </div>
        <div className="hidden @4xl:grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Unidade</span>
          <span>Referência</span>
          <span>Data</span>
          <span>Comprovante</span>
          <span className="text-right">Valor</span>
        </div>
        {payments.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <QrCode className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            Nenhum pagamento registrado pelas unidades ainda.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payments.map((p) => (
              <div key={`${p.unitId}-${p.id}`} className="grid @4xl:grid-cols-[2fr_1fr_1fr_1.2fr_1fr] gap-2 @4xl:gap-4 px-5 py-3 @4xl:items-center hover:bg-slate-50 transition-colors">
                <div className="font-medium text-slate-900 truncate">{p.unitName}</div>
                <div className="text-sm text-slate-600">{p.reference ?? '—'}</div>
                <div className="text-sm text-slate-600">{format(new Date(p.date + 'T00:00:00'), 'dd/MM/yyyy')}</div>
                <div className="text-sm">
                  {p.receiptUrl ? (
                    <a href={p.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                      <FileText className="w-4 h-4" /> Ver
                    </a>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </div>
                <div className="text-sm font-bold text-emerald-600 @4xl:text-right">{brl(p.amount)}</div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Kpi({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-xl font-display font-bold text-slate-900 truncate" title={value}>{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
