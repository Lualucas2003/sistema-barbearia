import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { usePlatform } from '../context/PlatformContext';
import { useCurrentUnit } from '../context/UnitContext';
import { motion, AnimatePresence } from 'motion/react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, isBefore, isSameDay, startOfToday, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Calendar as CalendarIcon, Clock, CheckCircle2, Scissors, User, Info, AlertCircle, Phone } from 'lucide-react';
import { TIME_SLOTS } from '../constants';

export function ClientPage() {
  const { barbers, services, appointments, addAppointment, shopConfig, dayConfigs } = useBarberState();
  const { whatsappEnabled } = usePlatform();
  const unit = useCurrentUnit();
  const askPhone = unit ? whatsappEnabled(unit) : false;
  const [selectedBarberId, setSelectedBarberId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [clientName, setClientName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [successCode, setSuccessCode] = useState('');

  const [currentMonth, setCurrentMonth] = useState<Date>(startOfMonth(startOfToday()));

  // Calendar logic
  const daysInMonth = eachDayOfInterval({
    start: currentMonth,
    end: endOfMonth(currentMonth),
  });
  
  const startDayOfWeek = getDay(currentMonth); // 0 = Sunday, 1 = Monday
  const blankDays = Array.from({ length: startDayOfWeek }).map((_, i) => i);
  const weekDaysHeader = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const timeToMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // Check if a barber is busy at a specific time and date
  const isTimeSlotOccupied = (barberId: string, time: string, date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const slotMins = timeToMinutes(time);
    
    return appointments.some((app) => {
      if (app.barberId !== barberId || app.date !== dateStr || app.status !== 'scheduled') return false;
      const appStartMins = timeToMinutes(app.time);
      const appDuration = app.serviceIds.reduce((sum, id) => {
        const s = services.find(serv => serv.id === id);
        return sum + (s?.durationMinutes || 30);
      }, 0);
      const appEndMins = appStartMins + appDuration;

      // Slot is occupied if it falls between the start and end of another appointment
      return slotMins >= appStartMins && slotMins < appEndMins;
    });
  };

  const getDayStatus = (date: Date) => {
    const today = startOfToday();
    if (isBefore(date, today)) return { type: 'past' };

    const dateStr = format(date, 'yyyy-MM-dd');
    const dayOfWeek = getDay(date);

    const specificDayConfig = dayConfigs.find(c => c.date === dateStr);
    
    // Closed?
    const isClosedGlobally = shopConfig.closedDaysOfWeek.includes(dayOfWeek);
    const isClosedSpecifically = specificDayConfig?.isClosed;
    if (isClosedSpecifically || (isClosedGlobally && !specificDayConfig)) {
      return { type: 'closed', note: specificDayConfig?.note };
    }

    // Atypical / Special Note?
    if (specificDayConfig?.note) {
      return { type: 'special', note: specificDayConfig.note };
    }

    // Fully Booked?
    if (selectedBarberId) {
      const allSlotsOccupied = TIME_SLOTS.every(time => isTimeSlotOccupied(selectedBarberId, time, date));
      if (allSlotsOccupied) {
        return { type: 'full' };
      }
    }

    return { type: 'available' };
  };

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime || !selectedBarberId || !selectedDate || selectedServiceIds.length === 0 || !clientName) return;
    if (askPhone && !phone.trim()) return;

    const totalPrice = selectedServiceIds.reduce((sum, id) => {
      const service = services.find(s => s.id === id);
      return sum + (service?.price || 0);
    }, 0);

    const appt = addAppointment({
      barberId: selectedBarberId,
      serviceIds: selectedServiceIds,
      clientName,
      phone: phone.trim() || undefined,
      date: format(selectedDate, 'yyyy-MM-dd'),
      time: selectedTime,
      price: totalPrice,
    });

    setSuccessCode(appt.code ?? '');
    setIsSuccess(true);
  };

  const resetFlow = () => {
    setSelectedBarberId(null);
    setSelectedDate(null);
    setSelectedTime(null);
    setSelectedServiceIds([]);
    setClientName('');
    setPhone('');
    setIsSuccess(false);
    setSuccessCode('');
  };

  if (isSuccess) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center p-12 h-[calc(100vh-2rem)]"
      >
        <div className="bg-white border border-slate-200 p-10 rounded-2xl flex flex-col items-center max-w-md text-center shadow-sm">
          <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-display font-bold text-slate-900 mb-2">Agendado!</h2>
          <p className="text-slate-500 mb-6">
            Seu horário foi marcado com sucesso. Te esperamos no dia{' '}
            <strong className="text-slate-900">{selectedDate ? format(selectedDate, 'dd/MM/yyyy') : ''}</strong> às{' '}
            <strong className="text-slate-900">{selectedTime}</strong>.
          </p>
          {successCode && (
            <div className="inline-flex flex-col items-center bg-slate-50 border border-slate-200 rounded-xl px-8 py-4 mb-6">
              <span className="text-xs text-slate-500">Código do agendamento</span>
              <span className="text-3xl font-display font-bold tracking-[0.2em] text-blue-600">{successCode}</span>
              <span className="text-[11px] text-slate-400 mt-1">Acompanhe o andamento pela aba “Acompanhar”.</span>
            </div>
          )}
          <button
            onClick={resetFlow}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-8 rounded-lg w-full transition-colors"
          >
            Fazer Novo Agendamento
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 pb-24">
      <header className="mb-6 md:mb-10 text-center">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight">Agendar Horário</h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Escolha o profissional e confira a agenda.</p>
      </header>

      <div className="space-y-10">
        {/* Step 1: Select Barber */}
        <section>
          <div className="flex items-center gap-3 mb-6 justify-center text-center">
            <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
              <User className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900">1. Escolha o Profissional</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {barbers.map((barber) => {
              const isSelected = selectedBarberId === barber.id;
              return (
                <motion.button
                  key={barber.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setSelectedBarberId(barber.id);
                    setSelectedDate(null);
                    setSelectedTime(null);
                  }}
                  className={`relative flex items-center p-4 rounded-xl border text-left transition-all shadow-sm ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-600/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <img src={barber.photoUrl} alt={barber.name} className="w-16 h-16 rounded-full object-cover bg-slate-100 mr-4 border border-slate-200" />
                  <div className="flex-1">
                    <h3 className={`font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>{barber.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">Ver agenda</p>
                  </div>
                  {isSelected && (
                    <div className="absolute top-4 right-4 text-blue-600">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Select Date (Month Calendar) */}
        <AnimatePresence>
          {selectedBarberId && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex items-center gap-3 mb-6 justify-center">
                <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
                  <CalendarIcon className="w-4 h-4" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900">2. Mês e Data</h2>
              </div>

              <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-4 md:p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <button 
                    onClick={() => setCurrentMonth(addDays(startOfMonth(currentMonth), -1))}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
                  >
                    &larr; <span className="hidden md:inline">Anterior</span>
                  </button>
                  <h3 className="text-lg md:text-xl font-bold capitalize text-slate-900">
                    {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
                  </h3>
                  <button 
                    onClick={() => setCurrentMonth(addDays(endOfMonth(currentMonth), 1))}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-600"
                  >
                    <span className="hidden md:inline">Próximo</span> &rarr;
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 md:gap-2 mb-4">
                  {weekDaysHeader.map(day => (
                    <div key={day} className="text-center text-[10px] md:text-xs font-bold text-slate-400 uppercase tracking-wider py-1 md:py-2">
                      {day}
                    </div>
                  ))}
                  
                  {/* Blank days for padding */}
                  {blankDays.map(i => (
                    <div key={`blank-${i}`} className="p-2 md:p-4 aspect-square rounded-lg bg-slate-50/50"></div>
                  ))}

                  {/* Actual days */}
                  {daysInMonth.map(date => {
                    const status = getDayStatus(date);
                    const isSelected = selectedDate && isSameDay(date, selectedDate);
                    
                    let bgClass = "bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50";
                    let disabled = false;
                    let badge = null;

                    if (status.type === 'past') {
                      bgClass = "bg-slate-50 border-slate-100 text-slate-400";
                      disabled = true;
                    } else if (status.type === 'closed') {
                      bgClass = "bg-slate-100 border-slate-200 text-slate-400";
                      disabled = true;
                      badge = <span className="hidden md:inline absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-medium opacity-60">Fechado</span>;
                    } else if (status.type === 'full') {
                      bgClass = "bg-red-50 border-red-200 text-red-700";
                      disabled = true;
                      badge = <span className="absolute bottom-1 right-1 text-red-500"><AlertCircle className="w-3 h-3"/></span>;
                    } else if (status.type === 'special') {
                      bgClass = "bg-yellow-50 border-yellow-200 text-yellow-800 hover:bg-yellow-100";
                      badge = <span className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full"></span>;
                    }

                    if (isSelected && !disabled) {
                      bgClass = "bg-blue-600 border-blue-600 text-white shadow-md transform scale-105 z-10";
                      badge = null; // Hide other badges when selected to keep it clean
                    }

                    return (
                      <button
                        key={date.toISOString()}
                        disabled={disabled}
                        onClick={() => {
                          setSelectedDate(date);
                          setSelectedTime(null); // reset time
                        }}
                        className={`relative aspect-square p-1 border rounded-md md:rounded-xl flex flex-col items-center justify-center transition-all ${bgClass}`}
                        title={status.note || ''}
                      >
                        <span className="text-sm md:text-lg font-bold">{format(date, 'd')}</span>
                        {badge}
                      </button>
                    );
                  })}
                </div>
                
                {/* Special Note Banner if selected day has one */}
                {selectedDate && getDayStatus(selectedDate).note && (
                  <div className="mt-4 p-3 md:p-4 bg-yellow-50 border-l-4 border-yellow-400 rounded-r-lg flex gap-3 text-yellow-800 text-sm">
                    <Info className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <span className="font-bold block mb-1">Aviso para este dia:</span>
                      {getDayStatus(selectedDate).note}
                    </div>
                  </div>
                )}
                
                {/* Legend */}
                <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs text-slate-500">
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-white border border-slate-300"></div> Disponível</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-yellow-100 border border-yellow-300"></div> Lembrete/Atípico</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-red-100 border border-red-300"></div> Lotado</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded bg-slate-100 border border-slate-300"></div> Fechado</div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 3: Select Time */}
        <AnimatePresence>
          {selectedDate && selectedBarberId && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex items-center gap-3 mb-6 justify-center">
                <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
                  <Clock className="w-4 h-4" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900">3. Horários Livres</h2>
              </div>

              <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-4 md:p-6 shadow-sm">
                <h3 className="text-center font-medium text-slate-700 mb-6 pb-4 border-b border-slate-100 capitalize">
                  {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                </h3>
                
                <div className="flex flex-col border border-slate-200 rounded-xl overflow-hidden shadow-inner bg-slate-50">
                  {TIME_SLOTS.map((time) => {
                    const isBusy = isTimeSlotOccupied(selectedBarberId, time, selectedDate);
                    const isSelected = selectedTime === time;
                    
                    return (
                      <div key={time} className="flex min-h-[4rem] border-b border-slate-200 last:border-0 relative">
                        {/* Time Label */}
                        <div className="w-20 sm:w-24 border-r border-slate-200 flex items-start justify-center pt-3 text-xs sm:text-sm font-medium text-slate-500 bg-white">
                          {time}
                        </div>
                        
                        {/* Slot Area */}
                        <div className="flex-1 p-1.5 bg-slate-50/50">
                          {isBusy ? (
                            <div className="h-full w-full bg-slate-200/60 rounded-lg flex items-center px-4 overflow-hidden relative">
                               <div className="absolute left-0 top-0 bottom-0 w-1 bg-slate-400 rounded-l-lg"></div>
                               <span className="text-sm font-medium text-slate-600">Ocupado</span>
                            </div>
                          ) : (
                            <button
                              onClick={() => setSelectedTime(time)}
                              className={`h-full w-full rounded-lg border transition-all text-left px-4 flex items-center justify-between ${
                                isSelected
                                  ? 'bg-blue-600 border-blue-600 text-white shadow-md'
                                  : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700'
                              }`}
                            >
                              <span className="text-sm font-semibold">{isSelected ? 'Agendando...' : 'Livre'}</span>
                              <span className={`text-xs ${isSelected ? 'text-blue-100' : 'text-blue-600'} font-medium`}>
                                {isSelected ? 'Horário Selecionado' : 'Selecionar'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Step 4: Select Service & Confirm */}
        <AnimatePresence>
          {selectedTime && selectedBarberId && selectedDate && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="pt-8 border-t border-slate-200"
            >
              <div className="flex items-center gap-3 mb-6 justify-center">
                <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-slate-600">
                  <Scissors className="w-4 h-4" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900">4. Finalizar</h2>
              </div>

              <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6 md:gap-8">
                <div className="space-y-3 overflow-hidden rounded-xl border border-slate-200">
                  <div className="bg-slate-50 border-b border-slate-200 px-4 py-3">
                    <h3 className="font-semibold text-slate-700">Tabela de Serviços</h3>
                  </div>
                  <table className="w-full text-left bg-white">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase font-medium border-b border-slate-200">
                      <tr>
                        <th className="px-2 sm:px-4 py-2 font-medium">Serviço</th>
                        <th className="px-2 sm:px-4 py-2 font-medium text-center">Tempo</th>
                        <th className="px-2 sm:px-4 py-2 font-medium text-right">Preço</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {services.map((service) => {
                        const isSelected = selectedServiceIds.includes(service.id);
                        return (
                          <tr
                            key={service.id}
                            onClick={() => {
                              setSelectedServiceIds(prev => 
                                prev.includes(service.id) ? prev.filter(id => id !== service.id) : [...prev, service.id]
                              );
                            }}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/50'
                                : 'hover:bg-slate-50/50'
                            }`}
                          >
                            <td className="px-2 sm:px-4 py-3 sm:py-4">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-blue-600 border-blue-600' : 'bg-white border-slate-300'}`}>
                                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                                </div>
                                <span className={`font-medium text-sm sm:text-base ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                  {service.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-2 sm:px-4 py-3 sm:py-4 text-center">
                              <span className={`text-xs sm:text-sm whitespace-nowrap ${isSelected ? 'text-blue-600' : 'text-slate-500'}`}>
                                {service.durationMinutes} min
                              </span>
                            </td>
                            <td className="px-2 sm:px-4 py-3 sm:py-4 text-right">
                              <span className={`font-bold ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                                R$ {service.price.toFixed(2)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="bg-white border border-slate-200 p-6 rounded-xl flex flex-col justify-between shadow-sm">
                  <form onSubmit={handleBooking} id="bookingForm" className="flex-1">
                    <label className="block mb-4">
                      <span className="block text-sm font-medium text-slate-700 mb-2">Seu Nome Completo</span>
                      <input
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Ex: João da Silva"
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all placeholder:text-slate-400"
                      />
                    </label>
                    {askPhone && (
                      <label className="block mb-4">
                        <span className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1.5"><Phone className="w-4 h-4 text-slate-400" /> WhatsApp</span>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(00) 00000-0000"
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all placeholder:text-slate-400"
                        />
                        <span className="text-[11px] text-slate-400 mt-1 block">Para lembretes por WhatsApp.</span>
                      </label>
                    )}
                  </form>

                  <div className="mt-4 md:mt-8">
                    <div className="flex justify-between items-center mb-6 pt-4 border-t border-slate-200">
                      <span className="font-medium text-slate-600">Total a pagar no local</span>
                      <span className="text-2xl md:text-3xl font-display font-bold text-slate-900">
                        R$ {selectedServiceIds.reduce((sum, id) => {
                          const service = services.find(s => s.id === id);
                          return sum + (service?.price || 0);
                        }, 0).toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      form="bookingForm"
                      disabled={selectedServiceIds.length === 0 || !clientName || (askPhone && !phone.trim())}
                      className="w-full bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-4 px-6 rounded-xl transition-all flex justify-center items-center gap-2 shadow-sm"
                    >
                      <CalendarIcon className="w-5 h-5" />
                      Confirmar
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
