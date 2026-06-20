import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay, isBefore, startOfToday, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type DayStatus = { type: 'past' | 'closed' | 'special' | 'open'; note?: string };

export function SchedulePage() {
  const { shopConfig, updateShopConfig, dayConfigs, updateDayConfig } = useBarberState();

  const [newSpecialDate, setNewSpecialDate] = useState('');
  const [newSpecialNote, setNewSpecialNote] = useState('');
  const [newSpecialIsClosed, setNewSpecialIsClosed] = useState(false);
  const [currentMonth, setCurrentMonth] = useState<Date>(startOfMonth(startOfToday()));

  const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const daysInMonth = eachDayOfInterval({ start: currentMonth, end: endOfMonth(currentMonth) });
  const blankDays = Array.from({ length: getDay(currentMonth) });

  const getDayStatus = (date: Date): DayStatus => {
    if (isBefore(date, startOfToday())) return { type: 'past' };
    const dateStr = format(date, 'yyyy-MM-dd');
    const cfg = dayConfigs.find((c) => c.date === dateStr);
    const closedWeekly = shopConfig.closedDaysOfWeek.includes(getDay(date));
    if (cfg?.isClosed || (closedWeekly && !cfg)) return { type: 'closed', note: cfg?.note };
    if (cfg?.note) return { type: 'special', note: cfg.note };
    return { type: 'open' };
  };

  const selectDayForEdit = (date: Date) => {
    setNewSpecialDate(format(date, 'yyyy-MM-dd'));
  };

  const toggleClosedDay = (dayIndex: number) => {
    const isClosed = shopConfig.closedDaysOfWeek.includes(dayIndex);
    const newDays = isClosed
      ? shopConfig.closedDaysOfWeek.filter((d) => d !== dayIndex)
      : [...shopConfig.closedDaysOfWeek, dayIndex];
    updateShopConfig({ closedDaysOfWeek: newDays });
  };

  const handleAddSpecialDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSpecialDate) {
      updateDayConfig({
        date: newSpecialDate,
        isClosed: newSpecialIsClosed,
        note: newSpecialNote || undefined,
      });
      setNewSpecialDate('');
      setNewSpecialNote('');
      setNewSpecialIsClosed(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-10">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
          <CalendarIcon className="w-7 h-7 text-slate-400" />
          Configuração da Agenda
        </h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Defina dias fechados, feriados e recados.</p>
      </header>

      {/* Calendário (estilo Google Agenda) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 md:p-6 shadow-sm mb-8">
        <div className="flex justify-between items-center mb-5">
          <button onClick={() => setCurrentMonth(addMonths(currentMonth, -1))} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg md:text-xl font-bold capitalize text-slate-900">
            {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
          </h2>
          <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2">
          {dayNames.map((d) => (
            <div key={d} className="text-center text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-wider py-1">{d}</div>
          ))}
          {blankDays.map((_, i) => (
            <div key={`b-${i}`} className="aspect-square rounded-lg bg-slate-50/40" />
          ))}
          {daysInMonth.map((date) => {
            const status = getDayStatus(date);
            const isToday = isSameDay(date, startOfToday());

            let cls = 'bg-white border-slate-200 text-slate-700 hover:border-slate-300';
            let label: React.ReactNode = null;
            if (status.type === 'past') cls = 'bg-slate-50 border-slate-100 text-slate-300';
            else if (status.type === 'closed') {
              cls = 'bg-red-50 border-red-200 text-red-700 hover:border-red-300';
              label = <span className="text-[8px] md:text-[10px] font-semibold leading-none mt-0.5">Fechado</span>;
            } else if (status.type === 'special') {
              cls = 'bg-amber-50 border-amber-300 text-amber-800 hover:border-amber-400';
            }

            return (
              <button
                key={date.toISOString()}
                onClick={() => selectDayForEdit(date)}
                title={status.note || (status.type === 'closed' ? 'Fechado' : status.type === 'open' ? 'Aberto (horário normal)' : '')}
                className={`relative aspect-square p-1 border rounded-lg md:rounded-xl flex flex-col items-center justify-start transition-colors text-left ${cls} ${isToday ? 'ring-2 ring-brand-blue' : ''}`}
              >
                <span className="text-xs md:text-base font-bold self-end pr-0.5">{format(date, 'd')}</span>
                {status.type === 'special' && status.note && (
                  <span className="hidden md:block text-[9px] leading-tight mt-0.5 line-clamp-2 w-full">{status.note}</span>
                )}
                {status.type === 'special' && (
                  <span className="md:hidden absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-amber-400 rounded-full" />
                )}
                {label}
              </button>
            );
          })}
        </div>

        {/* Legenda */}
        <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-white border border-slate-300" /> Aberto (normal)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" /> Horário especial</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-100 border border-red-300" /> Fechado</span>
          <span className="flex items-center gap-1.5 text-slate-400"><Info className="w-3.5 h-3.5" /> Clique num dia para configurá-lo abaixo</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Dias Fixos Fechados</h3>
          <p className="text-sm text-slate-500 mb-4">Selecione os dias da semana em que o estabelecimento não abre.</p>
          <div className="flex flex-wrap gap-2">
            {dayNames.map((name, index) => {
              const isClosed = shopConfig.closedDaysOfWeek.includes(index);
              return (
                <button
                  key={index}
                  onClick={() => toggleClosedDay(index)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors border ${
                    isClosed
                      ? 'bg-red-50 border-red-200 text-red-600'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">Datas Atípicas e Recados</h3>
          <p className="text-sm text-slate-500 mb-4">Especifique feriados ou recados como 'abrirá mais tarde'.</p>

          <form onSubmit={handleAddSpecialDay} className="flex flex-col gap-3 mb-6">
            <input
              type="date"
              value={newSpecialDate}
              onChange={(e) => setNewSpecialDate(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-600"
              required
            />
            <input
              type="text"
              placeholder="Lembrete (Ex: Abriremos às 13h)"
              value={newSpecialNote}
              onChange={(e) => setNewSpecialNote(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-600"
            />
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={newSpecialIsClosed}
                onChange={(e) => setNewSpecialIsClosed(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              O estabelecimento estará totalmente fechado neste dia
            </label>
            <button
              type="submit"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 mt-2 rounded-lg font-medium text-sm transition-colors"
            >
              Adicionar Data
            </button>
          </form>

          {dayConfigs.length > 0 && (
            <div className="space-y-2 mt-4 max-h-48 overflow-y-auto pr-2">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Datas Cadastradas</h4>
              {dayConfigs.map((config, index) => (
                <div key={index} className="flex flex-col p-3 rounded-lg border border-slate-200 bg-slate-50 gap-1 text-sm">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-700">{format(new Date(config.date), 'dd/MM/yyyy')}</span>
                    {config.isClosed ? (
                      <span className="text-xs text-red-600 bg-red-100 px-2 py-0.5 rounded font-medium">Fechado</span>
                    ) : (
                      <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-0.5 rounded font-medium">Lembrete</span>
                    )}
                  </div>
                  {config.note && <p className="text-slate-600 mt-1">{config.note}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
