import React, { useMemo, useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { format, startOfToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ListChecks, Plus, Check, RotateCcw, Trash2, User, X } from 'lucide-react';

const brl = (n: number) => `R$ ${n.toFixed(2)}`;

export function ClientListPage() {
  const { barbers, services, queue, addQueueEntry, updateQueueStatus, removeQueueEntry } = useBarberState();
  const { isOwner, barberId: myBarberId } = useUnitAuth();

  const [date, setDate] = useState(format(startOfToday(), 'yyyy-MM-dd'));
  const [clientName, setClientName] = useState('');
  const [barberFilter, setBarberFilter] = useState('');
  // Barbeiro só atende a si mesmo; dono escolhe.
  const barberId = isOwner ? barberFilter : myBarberId ?? '';
  const [serviceIds, setServiceIds] = useState<string[]>([]);

  const dayEntries = useMemo(
    () => queue.filter((q) => q.date === date && (isOwner || q.barberId === myBarberId)),
    [queue, date, isOwner, myBarberId],
  );
  const waiting = dayEntries.filter((q) => q.status === 'waiting');
  const done = dayEntries.filter((q) => q.status === 'done');

  const toggleService = (id: string) =>
    setServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    const price = serviceIds.reduce((sum, id) => sum + (services.find((s) => s.id === id)?.price ?? 0), 0);
    addQueueEntry({ date, clientName: clientName.trim(), barberId: barberId || undefined, serviceIds, price });
    setClientName('');
    setServiceIds([]);
  };

  const serviceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name).filter(Boolean).join(', ');

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
          <ListChecks className="w-7 h-7 text-blue-600" />
          Lista de Clientes do Dia
        </h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Agenda em lista — clientes por dia, sem horário fixo.</p>
      </header>

      {/* Seletor de dia */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-5 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <label className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-700">Dia:</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
          />
        </label>
        <div className="text-sm text-slate-500 capitalize">
          {format(new Date(date + 'T00:00:00'), "EEEE, dd 'de' MMMM", { locale: ptBR })}
          <span className="ml-3 inline-flex gap-2">
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">{waiting.length} na fila</span>
            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-medium">{done.length} atendidos</span>
          </span>
        </div>
      </div>

      {/* Adicionar cliente */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm mb-6">
        <h2 className="font-semibold text-slate-900 mb-4">Adicionar cliente à lista</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Nome do cliente *</span>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Ex: João da Silva"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              required
            />
          </label>
          <label className="block">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Profissional (opcional)</span>
            {isOwner ? (
              <select
                value={barberFilter}
                onChange={(e) => setBarberFilter(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              >
                <option value="">Qualquer um</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            ) : (
              <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-600">
                {barbers.find((b) => b.id === myBarberId)?.name ?? 'Você'}
              </div>
            )}
          </label>
        </div>

        {services.length > 0 && (
          <div className="mt-4">
            <span className="block text-sm font-medium text-slate-700 mb-2">Serviços (opcional)</span>
            <div className="flex flex-wrap gap-2">
              {services.map((s) => {
                const sel = serviceIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleService(s.id)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${sel ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                  >
                    {s.name} · {brl(s.price)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <button type="submit" className="mt-5 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors">
          <Plus className="w-4 h-4" /> Adicionar à lista
        </button>
      </form>

      {/* Lista do dia */}
      {dayEntries.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-500">
          <ListChecks className="w-10 h-10 mx-auto mb-3 text-slate-300" />
          Nenhum cliente na lista deste dia.
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden divide-y divide-slate-100">
          {dayEntries.map((q, i) => {
            const barber = barbers.find((b) => b.id === q.barberId);
            const isDone = q.status === 'done';
            const isCancelled = q.status === 'cancelled';
            return (
              <div key={q.id} className={`flex items-center gap-3 px-4 md:px-5 py-3 ${isCancelled ? 'opacity-50' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={`font-medium text-slate-900 flex items-center gap-2 ${isDone ? 'line-through text-slate-400' : ''}`}>
                    <User className="w-4 h-4 text-slate-400 shrink-0" />
                    {q.clientName}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {barber ? barber.name : 'Qualquer profissional'}
                    {q.phone && ` · 📱 ${q.phone}`}
                    {q.serviceIds.length > 0 && ` · ${serviceNames(q.serviceIds)}`}
                    {q.price > 0 && ` · ${brl(q.price)}`}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {!isDone ? (
                    <button onClick={() => updateQueueStatus(q.id, 'done')} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Marcar como atendido">
                      <Check className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => updateQueueStatus(q.id, 'waiting')} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors" title="Voltar para a fila">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  {!isCancelled ? (
                    <button onClick={() => updateQueueStatus(q.id, 'cancelled')} className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" title="Cancelar">
                      <X className="w-4 h-4" />
                    </button>
                  ) : (
                    <button onClick={() => updateQueueStatus(q.id, 'waiting')} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors" title="Reativar">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => removeQueueEntry(q.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Remover">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
