import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useCurrentUnit } from '../context/UnitContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { format, startOfToday, startOfWeek, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Clock, User, Calendar as CalendarIcon, LayoutList, X, Scissors, CheckCircle2, ListChecks, UserX, ArrowDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TIME_SLOTS } from '../constants';
import type { QueueEntry, Service } from '../types';

export function BarberPage() {
  const { barbers, appointments, services, addAppointment, queue, updateQueueStatus, updateAppointmentStatus } = useBarberState();
  const currentUnit = useCurrentUnit();
  const { viewAll, barberId: myBarberId } = useUnitAuth();
  // Barbeiro fica travado em si mesmo; dono pode escolher.
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    (!viewAll && myBarberId) || barbers[0]?.id || '',
  );
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'queue'>('week');

  // Abas conforme os módulos liberados na unidade:
  // agenda por horário -> Dia/Semana; agenda em lista -> Lista de Espera.
  const mods = currentUnit?.modules ?? [];
  const hasSchedule = mods.includes('agendamento');
  const hasList = mods.includes('lista');
  const views: Array<'day' | 'week' | 'queue'> =
    !hasSchedule && hasList ? ['queue'] : hasSchedule && hasList ? ['day', 'week', 'queue'] : ['day', 'week'];
  const activeView = views.includes(viewMode) ? viewMode : views[0];
  
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');
  
  // Day View specific data
  const todayAppointments = appointments
    .filter(app => app.barberId === selectedBarberId && app.date === todayStr)
    .sort((a, b) => a.time.localeCompare(b.time));

  // Week View specific data
  const weekStart = startOfWeek(startOfToday(), { weekStartsOn: 1 }); // Starts on Monday
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  // New Appointment state
  const [bookingParams, setBookingParams] = useState<{ date: Date, time: string } | null>(null);
  const [clientName, setClientName] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  const handleColumnClick = (e: React.MouseEvent<HTMLDivElement>, date: Date) => {
    // Only handle clicks on the background area
    if (e.target !== e.currentTarget) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    
    const hourHeight = 100;
    const hourOffset = Math.floor(y / hourHeight);
    const hour = hourOffset + 8; // Starts at 08:00
    const minute = (y % hourHeight) >= (hourHeight / 2) ? 30 : 0;
    
    const timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    
    setBookingParams({ date, time: timeStr });
    setClientName('');
    setSelectedServiceIds([]);
  };

  const handleCreateAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingParams || !selectedBarberId || selectedServiceIds.length === 0 || !clientName) return;

    const totalPrice = selectedServiceIds.reduce((sum, id) => {
      const service = services.find(s => s.id === id);
      return sum + (service?.price || 0);
    }, 0);

    addAppointment({
      barberId: selectedBarberId,
      serviceIds: selectedServiceIds,
      clientName,
      date: format(bookingParams.date, 'yyyy-MM-dd'),
      time: bookingParams.time,
      price: totalPrice,
    });

    setBookingParams(null);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight">Minha Agenda</h1>
          <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Acompanhe seus horários e serviços.</p>
        </div>
        
        <div className="w-full md:w-64 flex flex-col gap-4">
          {viewAll ? (
            <select
              value={selectedBarberId}
              onChange={(e) => setSelectedBarberId(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-blue-600 transition-colors appearance-none"
            >
              {barbers.map(db => (
                <option key={db.id} value={db.id}>{db.name}</option>
              ))}
            </select>
          ) : (
            <div className="w-full bg-slate-100 border border-slate-200 rounded-lg px-4 py-3 text-slate-700 font-medium">
              {barbers.find((b) => b.id === selectedBarberId)?.name ?? 'Meu perfil'}
            </div>
          )}
        </div>
      </header>

      {views.length > 1 && (
        <div className="flex items-center gap-4 mb-8">
          <div className="bg-white border border-slate-200 p-1 rounded-lg flex overflow-hidden shadow-sm">
            {views.includes('day') && (
              <button
                onClick={() => setViewMode('day')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm transition-colors ${
                  activeView === 'day' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-600'
                }`}
              >
                <LayoutList className="w-4 h-4" />
                Visão do Dia
              </button>
            )}
            {views.includes('week') && (
              <button
                onClick={() => setViewMode('week')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm transition-colors ${
                  activeView === 'week' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-600'
                }`}
              >
                <CalendarIcon className="w-4 h-4" />
                Visão da Semana
              </button>
            )}
            {views.includes('queue') && (
              <button
                onClick={() => setViewMode('queue')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm transition-colors ${
                  activeView === 'queue' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-600'
                }`}
              >
                <ListChecks className="w-4 h-4" />
                Lista de Espera
              </button>
            )}
          </div>
        </div>
      )}

      {activeView === 'queue' ? (
        <QueueView
          entries={queue.filter((q) => q.date === todayStr && (q.barberId === selectedBarberId || (viewAll && !q.barberId)))}
          services={services}
          onDone={(id) => updateQueueStatus(id, 'done')}
          onNoShow={(id) => updateQueueStatus(id, 'cancelled')}
          onReopen={(id) => updateQueueStatus(id, 'waiting')}
        />
      ) : activeView === 'day' ? (
        <div className="flex flex-col gap-6">
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-3">
            Hoje, {format(startOfToday(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
            <span className="px-3 py-1 bg-slate-100 text-slate-600 text-sm rounded-full font-medium ml-2">
              {todayAppointments.length} cortes
            </span>
          </h2>

          <div className="flex flex-col border border-slate-200 rounded-xl overflow-hidden shadow-inner bg-slate-50">
            {TIME_SLOTS.map((time) => {
              // Find if this time slot is the START of an appointment
              const startingApp = todayAppointments.find(app => app.time === time);
              
              // Check if it falls WITHIN a running appointment, but not the start
              const timeToMinutes = (t: string) => {
                const [h, m] = t.split(':').map(Number);
                return h * 60 + m;
              };
              
              const slotMins = timeToMinutes(time);
              const runningApp = !startingApp ? todayAppointments.find(app => {
                if (app.status !== 'scheduled') return false;
                const startMins = timeToMinutes(app.time);
                const duration = app.serviceIds.reduce((sum, id) => {
                  const s = services.find(serv => serv.id === id);
                  return sum + (s?.durationMinutes || 30);
                }, 0);
                return slotMins > startMins && slotMins < (startMins + duration);
              }) : null;

              return (
                <div key={time} className="flex min-h-[5rem] border-b border-slate-200 last:border-0 relative">
                  {/* Time Label */}
                  <div className="w-20 sm:w-24 border-r border-slate-200 flex items-start justify-center pt-3 text-xs sm:text-sm font-medium text-slate-500 bg-white">
                    {time}
                  </div>
                  
                  {/* Slot Area */}
                  <div className="flex-1 p-1.5 bg-slate-50/50">
                    {startingApp ? (
                      <div className="h-full w-full bg-white border border-blue-200 rounded-lg shadow-sm flex flex-col md:flex-row md:items-center p-3 relative overflow-hidden">
                        <div className={`absolute left-0 top-0 bottom-0 w-1 ${startingApp.status === 'completed' ? 'bg-emerald-500' : 'bg-blue-500'}`}></div>
                        <div className="flex-1 pl-2">
                          <h3 className="font-semibold text-slate-900 text-sm md:text-base flex items-center gap-2 flex-wrap">
                            <User className="w-4 h-4 text-slate-500" />
                            {startingApp.clientName}
                            <span className="font-mono text-xs tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{startingApp.code ?? startingApp.id.slice(0, 4).toUpperCase()}</span>
                            {startingApp.status === 'completed' && <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">Concluído</span>}
                          </h3>
                          <p className="text-slate-500 text-xs md:text-sm mt-1 mb-2 md:mb-0">
                            {startingApp.serviceIds.map(id => services.find(s => s.id === id)?.name).filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <div className="text-left md:text-right pl-2 md:pl-0 flex flex-col items-start md:items-end gap-2 w-full md:w-auto">
                           <span className="font-bold text-slate-900 text-sm">R$ {startingApp.price.toFixed(2)}</span>
                           {startingApp.status === 'completed' ? (
                             <button onClick={() => updateAppointmentStatus(startingApp.id, 'scheduled')} className="text-xs font-medium text-slate-500 hover:bg-slate-100 px-2 py-1 rounded-lg transition-colors">Reabrir</button>
                           ) : (
                             <button onClick={() => updateAppointmentStatus(startingApp.id, 'completed')} className="flex items-center gap-1 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 rounded-lg transition-colors"><CheckCircle2 className="w-3.5 h-3.5" /> Concluir</button>
                           )}
                        </div>
                      </div>
                    ) : runningApp ? (
                      <div className="h-full w-full bg-blue-50/30 rounded-lg flex items-center px-4 overflow-hidden relative opacity-70">
                         <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-300"></div>
                         <span className="text-xs font-medium text-blue-800">em andamento ({runningApp.clientName})</span>
                      </div>
                    ) : (
                      <div className="h-full w-full flex items-center">
                         <span className="text-xs font-medium text-slate-300 ml-4 hidden md:inline">Disponível</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <h2 className="text-xl font-semibold text-slate-900 capitalize">
            Semana de {format(weekStart, "dd 'de' MMMM", { locale: ptBR })}
          </h2>
          
          <div className="overflow-x-auto pb-4">
            <div className="min-w-[900px] border border-slate-200 rounded-xl bg-white shadow-sm flex flex-col">
              {/* Header grid */}
              <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50 relative z-10">
                <div className="p-3 border-r border-slate-200"></div>
                {weekDays.map(day => (
                  <div key={day.toISOString()} className="p-3 text-center border-r border-slate-200 last:border-r-0">
                    <div className="text-xs text-slate-500 uppercase font-medium">{format(day, 'eee', { locale: ptBR })}</div>
                    <div className="flex justify-center mt-1">
                      <div className={`text-lg font-bold w-8 h-8 flex items-center justify-center rounded-full ${format(day, 'yyyy-MM-dd') === todayStr ? 'bg-blue-600 text-white' : 'text-slate-700'}`}>
                        {format(day, 'dd')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Body grid */}
              <div className="relative grid grid-cols-[60px_repeat(7,1fr)] bg-white overflow-y-auto" style={{ height: '600px' }}>
                {/* Background grid lines */}
                <div className="col-start-1 col-end-9 row-start-1 absolute inset-0 pointer-events-none">
                  {Array.from({ length: 13 }).map((_, i) => (
                    <div key={i} className="border-b border-slate-100 w-full" style={{ height: '100px' }}></div>
                  ))}
                </div>

                {/* Time labels axis */}
                <div className="col-start-1 row-start-1 border-r border-slate-200 bg-slate-50 relative z-10">
                  {Array.from({ length: 13 }).map((_, i) => {
                    const hour = i + 8; // 08:00 to 20:00 labels (13 slots of 100px)
                    return (
                      <div key={hour} className="relative cursor-default" style={{ height: '100px' }}>
                        {i !== 0 && (
                          <span className="absolute -top-2.5 right-2 text-[10px] font-medium text-slate-400 bg-slate-50 px-1">
                            {hour.toString().padStart(2, '0')}:00
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Days columns */}
                {weekDays.map((day, dayIndex) => {
                  const dayStr = format(day, 'yyyy-MM-dd');
                  const dayAppointments = appointments.filter(a => a.barberId === selectedBarberId && a.date === dayStr && a.status === 'scheduled');
                  
                  return (
                    <div 
                      key={dayStr} 
                      className="col-start-auto col-end-auto relative border-r border-slate-100 last:border-r-0 h-full cursor-crosshair hover:bg-slate-50/50" 
                      style={{ height: '1300px' }}
                      onClick={(e) => handleColumnClick(e, day)}
                    >
                      {/* Interactive click area for new appointments could go here */}
                      <div className="absolute inset-0 z-0 pointer-events-none"></div>
                      
                      {dayAppointments.map(app => {
                        const [h, m] = app.time.split(':').map(Number);
                        const hourHeight = 100;
                        // Starts at 08:00 = 0px
                        const top = (h - 8) * hourHeight + (m / 60) * hourHeight;
                        const duration = app.serviceIds.reduce((sum, id) => {
                          const s = services.find(serv => serv.id === id);
                          return sum + (s?.durationMinutes || 30);
                        }, 0);
                        const height = (duration / 60) * hourHeight;
                        
                        // Alternate colors like Google Calendar (blue and orange/salmon)
                        const colorCycle = ['bg-[#039be5]', 'bg-[#ef6c00]', 'bg-[#33b679]', 'bg-[#8e24aa]'];
                        const colorHash = app.id.length % colorCycle.length;
                        // To match the image requested closely: 
                        // Image has dark bg blocks with blue/red borders and text, or filled bg
                        // We'll use a semi-transparent block with solid border left
                        const isEven = colorHash % 2 === 0;

                        return (
                          <div
                            key={app.id}
                            className={`absolute left-0 right-1 border rounded-md overflow-hidden py-1 px-1.5 flex flex-col shadow-sm cursor-pointer hover:shadow-md transition-shadow z-10
                              ${isEven 
                                  ? 'bg-blue-50 border-blue-400 border-l-4 text-blue-900' 
                                  : 'bg-orange-50 border-orange-400 border-l-4 text-orange-900'
                                }
                            `}
                            style={{ top: `${top}px`, height: `${height}px` }}
                          >
                            <span className="text-[11px] font-bold truncate leading-tight mb-0.5">
                              {app.clientName}
                            </span>
                            <span className={`text-[10px] truncate leading-tight ${isEven ? 'text-blue-700' : 'text-orange-700'}`}>
                              {app.time} - {duration}m
                            </span>
                            {height >= 60 && (
                              <span className={`text-[9px] truncate mt-1 ${isEven ? 'text-blue-600' : 'text-orange-600'}`}>
                                {app.serviceIds.map(id => services.find(s=>s.id === id)?.name).filter(Boolean).join(', ')}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Appointment Modal */}
      <AnimatePresence>
        {bookingParams && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setBookingParams(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-200">
                <h2 className="text-xl font-semibold text-slate-900">Novo Agendamento</h2>
                <button
                  onClick={() => setBookingParams(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-6 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <CalendarIcon className="w-4 h-4" />
                  <span className="font-medium text-slate-900">{format(bookingParams.date, "dd 'de' MMMM", { locale: ptBR })}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Clock className="w-4 h-4" />
                  <span className="font-medium text-slate-900">{bookingParams.time}</span>
                </div>
              </div>

              <form onSubmit={handleCreateAppointment} className="p-4 sm:p-6 flex flex-col gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nome do Cliente</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: João da Silva"
                    className="w-full bg-white border border-slate-300 rounded-lg px-4 py-2.5 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Serviços</label>
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-2">
                    {services.map((service) => {
                      const isSelected = selectedServiceIds.includes(service.id);
                      return (
                        <div
                          key={service.id}
                          onClick={() => {
                            setSelectedServiceIds(prev => 
                              prev.includes(service.id) ? prev.filter(id => id !== service.id) : [...prev, service.id]
                            );
                          }}
                          className={`cursor-pointer w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600/30'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-5 h-5 rounded flex items-center justify-center border ${isSelected ? 'bg-blue-600 border-blue-600' : 'bg-white border-slate-300'}`}>
                               {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                            </div>
                            <div className="flex flex-col">
                              <span className={`font-medium text-sm ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                {service.name}
                              </span>
                              <span className={`text-xs ${isSelected ? 'text-blue-500' : 'text-slate-500'}`}>
                                {service.durationMinutes} min
                              </span>
                            </div>
                          </div>
                          <span className={`font-bold text-sm ${isSelected ? 'text-blue-700' : 'text-slate-700'}`}>
                            R$ {service.price.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="submit"
                    disabled={selectedServiceIds.length === 0 || !clientName}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    Confirmar Agendamento
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---- Visão de Lista de Espera (fila) ---- */
function QueueView({
  entries,
  services,
  onDone,
  onNoShow,
  onReopen,
}: {
  entries: QueueEntry[];
  services: Service[];
  onDone: (id: string) => void;
  onNoShow: (id: string) => void;
  onReopen: (id: string) => void;
}) {
  const brl = (n: number) => `R$ ${n.toFixed(2)}`;
  const serviceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name).filter(Boolean).join(', ');
  const codeOf = (q: QueueEntry) => q.code ?? q.id.slice(0, 4).toUpperCase();

  const waiting = entries.filter((q) => q.status === 'waiting');
  const done = entries.filter((q) => q.status === 'done');
  const current = waiting[0];
  const next = waiting.slice(1);

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      {/* Instrução */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3 text-sm text-blue-800">
        <ListChecks className="w-5 h-5 shrink-0" />
        <p>
          Conclua o atendimento em <strong>“Finalizar corte”</strong> para a fila andar — o próximo cliente vira o
          atual automaticamente.
        </p>
      </div>

      {/* Atendendo agora */}
      <section>
        <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Atendendo agora</h2>
        {current ? (
          <div className="bg-white border-2 border-blue-500 rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center text-lg font-bold shrink-0">1</div>
                <div className="min-w-0">
                  <div className="text-lg font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                    <User className="w-5 h-5 text-slate-400" /> {current.clientName}
                    <span className="font-mono text-sm tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{codeOf(current)}</span>
                  </div>
                  <div className="text-sm text-slate-500 truncate">
                    {current.serviceIds.length > 0 ? serviceNames(current.serviceIds) : 'Sem serviço definido'}
                    {current.price > 0 && ` · ${brl(current.price)}`}
                  </div>
                  {current.phone && <div className="text-xs text-slate-400">📱 {current.phone}</div>}
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 mt-5">
              <button
                onClick={() => onDone(current.id)}
                className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
              >
                <CheckCircle2 className="w-5 h-5" /> Finalizar corte
              </button>
              <button
                onClick={() => onNoShow(current.id)}
                className="flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 font-medium py-3 px-5 rounded-xl transition-colors"
              >
                <UserX className="w-5 h-5" /> Não compareceu
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-slate-500">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-emerald-300" />
            Fila vazia! Nenhum cliente aguardando.
          </div>
        )}
      </section>

      {/* Próximos */}
      {next.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <ArrowDown className="w-3.5 h-3.5" /> Próximos na fila ({next.length})
          </h2>
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden divide-y divide-slate-100">
            {next.map((q, i) => (
              <div key={q.id} className="flex items-center gap-3 px-4 py-3">
                <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-sm font-bold shrink-0">{i + 2}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-slate-900 truncate flex items-center gap-2">
                    {q.clientName}
                    <span className="font-mono text-xs tracking-widest text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded shrink-0">{codeOf(q)}</span>
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {q.serviceIds.length > 0 ? serviceNames(q.serviceIds) : 'Sem serviço'}
                    {q.price > 0 && ` · ${brl(q.price)}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Concluídos */}
      {done.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Concluídos hoje ({done.length})</h2>
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden divide-y divide-slate-100">
            {done.map((q) => (
              <div key={q.id} className="flex items-center gap-3 px-4 py-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <span className="flex-1 text-slate-500 line-through truncate">{q.clientName}</span>
                <button onClick={() => onReopen(q.id)} className="text-xs font-medium text-blue-600 hover:text-blue-700">
                  Reabrir
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
