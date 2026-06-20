import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import {
  Boxes, Plus, Pencil, Trash2, ArrowLeft, Check, Lock, Wrench, AlertTriangle,
  Minus, PackagePlus, DollarSign, Package,
} from 'lucide-react';
import { format, parseISO, addDays, differenceInCalendarDays, startOfToday } from 'date-fns';
import type { StockItem } from '../types';

const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

type Maint = { status: 'ok' | 'soon' | 'overdue'; next: Date; daysLeft: number } | null;

function maintenanceInfo(item: StockItem): Maint {
  if (!item.maintenanceIntervalDays || !item.lastMaintenance) return null;
  const next = addDays(parseISO(item.lastMaintenance), item.maintenanceIntervalDays);
  const daysLeft = differenceInCalendarDays(next, startOfToday());
  const status = daysLeft < 0 ? 'overdue' : daysLeft <= 7 ? 'soon' : 'ok';
  return { status, next, daysLeft };
}

const isLow = (i: StockItem) => i.minQuantity != null && i.quantity <= i.minQuantity;

export function StockPage() {
  const { stock, addStockItem, updateStockItem, removeStockItem } = useBarberState();
  const { isOwner } = useUnitAuth();
  const [mode, setMode] = useState<{ kind: 'list' } | { kind: 'create' } | { kind: 'edit'; item: StockItem }>({ kind: 'list' });

  if (mode.kind === 'create') return <StockForm onClose={() => setMode({ kind: 'list' })} onSave={(d) => { addStockItem(d); setMode({ kind: 'list' }); }} />;
  if (mode.kind === 'edit') return <StockForm item={mode.item} onClose={() => setMode({ kind: 'list' })} onSave={(d) => { updateStockItem(mode.item.id, d); setMode({ kind: 'list' }); }} />;

  const totalValue = stock.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const lowCount = stock.filter(isLow).length;
  const maintPending = stock.filter((i) => { const m = maintenanceInfo(i); return m && m.status !== 'ok'; }).length;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <Boxes className="w-7 h-7 text-blue-600" /> Controle de Estoque
          </h1>
          <p className="text-sm md:text-base text-slate-500 mt-1">Materiais e equipamentos do estabelecimento.</p>
        </div>
        {isOwner && (
          <button onClick={() => setMode({ kind: 'create' })} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
            <Plus className="w-5 h-5" /> Novo item
          </button>
        )}
      </header>

      {!isOwner && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 mb-6 text-sm text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4" /> Somente leitura — apenas o administrador edita o estoque.
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Kpi label="Itens cadastrados" value={String(stock.length)} icon={Package} color="text-blue-600 bg-blue-50" />
        <Kpi label="Valor em estoque" value={brl(totalValue)} icon={DollarSign} color="text-emerald-600 bg-emerald-50" />
        <Kpi label="Estoque baixo" value={String(lowCount)} icon={AlertTriangle} color="text-amber-600 bg-amber-50" />
        <Kpi label="Manutenções pendentes" value={String(maintPending)} icon={Wrench} color="text-rose-600 bg-rose-50" />
      </div>

      {stock.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-500">
          <Boxes className="w-10 h-10 mx-auto mb-3 text-slate-300" />
          Nenhum item no estoque.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stock.map((item) => {
            const m = maintenanceInfo(item);
            const low = isLow(item);
            const costPerUse = item.usesPerClient && item.usesPerClient > 0 ? item.unitPrice / item.usesPerClient : null;
            return (
              <div key={item.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 truncate">{item.name}</h3>
                    {item.category && <span className="text-xs text-slate-500">{item.category}</span>}
                  </div>
                  {isOwner && (
                    <div className="flex gap-0.5 shrink-0">
                      <button onClick={() => setMode({ kind: 'edit', item })} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => { if (confirm(`Excluir "${item.name}"?`)) removeStockItem(item.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>

                {/* Quantidade */}
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-3">
                  <span className="text-sm text-slate-500">Quantidade</span>
                  <div className="flex items-center gap-2">
                    {isOwner && (
                      <button onClick={() => updateStockItem(item.id, { quantity: Math.max(0, item.quantity - 1) })} className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100" title="Dar baixa"><Minus className="w-3.5 h-3.5" /></button>
                    )}
                    <span className={`font-bold tabular-nums ${low ? 'text-amber-600' : 'text-slate-900'}`}>{item.quantity}</span>
                    {isOwner && (
                      <button onClick={() => updateStockItem(item.id, { quantity: item.quantity + 1 })} className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100" title="Repor"><PackagePlus className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                {low && (
                  <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-3">
                    <AlertTriangle className="w-3.5 h-3.5" /> Estoque baixo (mín. {item.minQuantity})
                  </div>
                )}

                {/* Detalhes */}
                <dl className="text-sm space-y-1.5 flex-1">
                  <Row label="Preço unitário" value={brl(item.unitPrice)} />
                  <Row label="Valor total" value={brl(item.quantity * item.unitPrice)} />
                  {item.usesPerClient != null && <Row label="Usos por cliente" value={String(item.usesPerClient)} />}
                  {costPerUse != null && <Row label="Custo por uso" value={brl(costPerUse)} />}
                  {item.durabilityValue != null && <Row label="Durabilidade média" value={`${item.durabilityValue} ${item.durabilityUnit ?? 'dias'}`} />}
                </dl>

                {/* Manutenção */}
                {item.maintenanceIntervalDays != null && (
                  <div className="mt-3 pt-3 border-t border-slate-100">
                    {m ? (
                      <div className={`flex items-center gap-2 text-xs rounded-lg px-2.5 py-1.5 ${
                        m.status === 'overdue' ? 'bg-rose-50 text-rose-700' : m.status === 'soon' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        <Wrench className="w-3.5 h-3.5 shrink-0" />
                        {m.status === 'overdue'
                          ? `Manutenção vencida há ${Math.abs(m.daysLeft)} dia(s)`
                          : `Próxima manutenção em ${m.daysLeft} dia(s) (${format(m.next, 'dd/MM/yyyy')})`}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">Manutenção a cada {item.maintenanceIntervalDays} dias — sem registro.</div>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => updateStockItem(item.id, { lastMaintenance: format(startOfToday(), 'yyyy-MM-dd') })}
                        className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 py-1.5 rounded-lg transition-colors"
                      >
                        <Wrench className="w-3.5 h-3.5" /> Registrar manutenção hoje
                      </button>
                    )}
                  </div>
                )}

                {item.notes && <p className="text-xs text-slate-400 mt-3">{item.notes}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function Kpi({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}><Icon className="w-5 h-5" /></div>
      <div className="text-xl font-display font-bold text-slate-900 truncate" title={value}>{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}

const inputCls = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

function StockForm({ item, onClose, onSave }: { item?: StockItem; onClose: () => void; onSave: (data: Omit<StockItem, 'id' | 'createdAt'>) => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [category, setCategory] = useState(item?.category ?? '');
  const [quantity, setQuantity] = useState(item?.quantity?.toString() ?? '0');
  const [minQuantity, setMinQuantity] = useState(item?.minQuantity?.toString() ?? '');
  const [unitPrice, setUnitPrice] = useState(item?.unitPrice?.toString() ?? '');
  const [usesPerClient, setUsesPerClient] = useState(item?.usesPerClient?.toString() ?? '');
  const [durabilityValue, setDurabilityValue] = useState(item?.durabilityValue?.toString() ?? '');
  const [durabilityUnit, setDurabilityUnit] = useState<StockItem['durabilityUnit']>(item?.durabilityUnit ?? 'meses');
  const [maintInterval, setMaintInterval] = useState(item?.maintenanceIntervalDays?.toString() ?? '');
  const [lastMaintenance, setLastMaintenance] = useState(item?.lastMaintenance ?? '');
  const [notes, setNotes] = useState(item?.notes ?? '');

  const num = (s: string) => (s.trim() === '' ? undefined : Number(s));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      category: category.trim() || undefined,
      quantity: Number(quantity) || 0,
      minQuantity: num(minQuantity),
      unitPrice: Number(unitPrice) || 0,
      usesPerClient: num(usesPerClient),
      durabilityValue: num(durabilityValue),
      durabilityUnit,
      maintenanceIntervalDays: num(maintInterval),
      lastMaintenance: lastMaintenance || undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <form onSubmit={submit} className="max-w-3xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
        <h2 className="text-xl font-semibold text-slate-900">{item ? `Editar: ${item.name}` : 'Novo item de estoque'}</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm grid sm:grid-cols-2 gap-5">
        <Field label="Nome *"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Lâmina descartável" className={inputCls} autoFocus required /></Field>
        <Field label="Categoria"><input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Consumível, Equipamento..." className={inputCls} /></Field>
        <Field label="Quantidade em estoque"><input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputCls} /></Field>
        <Field label="Estoque mínimo (alerta)"><input type="number" min="0" value={minQuantity} onChange={(e) => setMinQuantity(e.target.value)} placeholder="Ex: 10" className={inputCls} /></Field>
        <Field label="Preço unitário (R$)"><input type="number" min="0" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} placeholder="0,00" className={inputCls} /></Field>
        <Field label="Usos por cliente"><input type="number" min="0" value={usesPerClient} onChange={(e) => setUsesPerClient(e.target.value)} placeholder="Ex: 1" className={inputCls} /></Field>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900 mb-4">Durabilidade e manutenção</h3>
        <div className="grid sm:grid-cols-2 gap-5">
          <Field label="Durabilidade média">
            <div className="flex gap-2">
              <input type="number" min="0" value={durabilityValue} onChange={(e) => setDurabilityValue(e.target.value)} placeholder="Ex: 3" className={inputCls} />
              <select value={durabilityUnit} onChange={(e) => setDurabilityUnit(e.target.value as StockItem['durabilityUnit'])} className={inputCls + ' w-32'}>
                <option value="dias">dias</option>
                <option value="semanas">semanas</option>
                <option value="meses">meses</option>
              </select>
            </div>
          </Field>
          <Field label="Manutenção a cada (dias)"><input type="number" min="0" value={maintInterval} onChange={(e) => setMaintInterval(e.target.value)} placeholder="Ex: 90" className={inputCls} /></Field>
          <Field label="Última manutenção"><input type="date" value={lastMaintenance} onChange={(e) => setLastMaintenance(e.target.value)} className={inputCls} /></Field>
          <Field label="Observações"><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anotações" className={inputCls} /></Field>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-lg font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
        <button type="submit" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm">
          <Check className="w-4 h-4" /> {item ? 'Salvar' : 'Adicionar'}
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
