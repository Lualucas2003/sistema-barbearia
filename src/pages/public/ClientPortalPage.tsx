import React, { useState } from 'react';
import { format, startOfToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Scissors, CalendarDays, ListChecks, CheckCircle2, User, Users, Clock, Ticket } from 'lucide-react';
import { useBarberState } from '../../context/BarberContext';
import { usePlatform } from '../../context/PlatformContext';
import { useCurrentUnit, UnitContextProvider } from '../../context/UnitContext';
import { buildSurfaceStyle } from '../../data/themes';
import { SurfaceBackground } from '../../components/SurfaceBackground';
import { Phone } from 'lucide-react';
import type { Unit } from '../../types';
import { ClientPage } from '../ClientPage';

const brl = (n: number) => `R$ ${n.toFixed(2)}`;

/** Portal público da unidade: só agendar horário e/ou entrar na lista de espera. */
export function ClientPortalPage({ unit }: { unit: Unit }) {
  const hasBooking = unit.modules.includes('agendamento');
  const hasList = unit.modules.includes('lista');
  const [tab, setTab] = useState<'agenda' | 'lista'>(hasBooking ? 'agenda' : 'lista');

  // Aparência da tela do cliente (cai na dos barbeiros quando não personalizada).
  const cDark = unit.clientThemeDark ?? unit.themeDark;
  const cBgColor = unit.clientBgColor ?? unit.bgColor;
  const useClientImg = !!unit.clientBgImageUrl;
  const cImg = unit.clientBgImageUrl ?? unit.bgImageUrl;
  const cImgOpacity = useClientImg ? unit.clientBgImageOpacity : unit.bgImageOpacity;
  const cImgBlur = useClientImg ? unit.clientBgImageBlur : unit.bgImageBlur;

  return (
    <UnitContextProvider value={unit}>
    <div style={buildSurfaceStyle({ themeId: unit.clientThemeId ?? unit.themeId, dark: cDark, bgColor: cBgColor })} className="relative min-h-[100dvh] pb-[env(safe-area-inset-bottom)] bg-slate-50 flex flex-col">
      {cImg && <SurfaceBackground imageUrl={cImg} dark={cDark} bgColor={cBgColor} opacity={cImgOpacity} blur={cImgBlur} />}
      {/* Cabeçalho da barbearia */}
      <header className="relative z-10 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          {unit.logoUrl ? (
            <img src={unit.logoUrl} alt={unit.name} className="w-11 h-11 rounded-lg object-contain bg-white border border-slate-200 shrink-0" />
          ) : (
            <div className="w-11 h-11 bg-brand-red rounded-lg flex items-center justify-center text-white shrink-0">
              <Scissors className="w-6 h-6" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-wide text-slate-900 uppercase leading-tight truncate">{unit.name}</h1>
            {(unit.tagline || unit.segment) && <p className="text-xs text-slate-500 font-medium truncate">{unit.tagline || unit.segment}</p>}
          </div>
        </div>

        {/* Abas (só quando as duas formas estão liberadas) */}
        {hasBooking && hasList && (
          <div className="max-w-5xl mx-auto px-4 pb-3 flex gap-2">
            <button
              onClick={() => setTab('agenda')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${tab === 'agenda' ? 'bg-brand-blue text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              <CalendarDays className="w-4 h-4" /> Agendar horário
            </button>
            <button
              onClick={() => setTab('lista')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${tab === 'lista' ? 'bg-brand-blue text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              <ListChecks className="w-4 h-4" /> Lista de espera
            </button>
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1">
        {!hasBooking && !hasList ? (
          <div className="max-w-md mx-auto text-center p-12 text-slate-500">
            Esta unidade não tem agendamento online disponível no momento.
          </div>
        ) : tab === 'agenda' && hasBooking ? (
          <AgendaSection />
        ) : (
          <QueueSignup />
        )}
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-slate-400">Agendamento online · {unit.name}</footer>
    </div>
    </UnitContextProvider>
  );
}

/** Agenda por horário no portal: sub-abas Agendar / Acompanhar. */
function AgendaSection() {
  const [sub, setSub] = useState<'agendar' | 'acompanhar'>('agendar');
  return (
    <div>
      <div className="max-w-xl mx-auto px-4 pt-4">
        <div className="flex gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setSub('agendar')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-colors ${sub === 'agendar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <CalendarDays className="w-4 h-4" /> Agendar
          </button>
          <button
            onClick={() => setSub('acompanhar')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-colors ${sub === 'acompanhar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            <Users className="w-4 h-4" /> Acompanhar
          </button>
        </div>
      </div>
      {sub === 'agendar' ? <ClientPage /> : <AppointmentProgress />}
    </div>
  );
}

/** Andamento dos agendamentos do dia (anonimizado, por código). */
function AppointmentProgress() {
  const { appointments, services, barbers } = useBarberState();
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');
  const [date, setDate] = useState(todayStr);
  const [viewBarberId, setViewBarberId] = useState('');

  const codeOf = (a: { code?: string; id: string }) => a.code ?? a.id.slice(0, 4).toUpperCase();
  const serviceNames = (ids: string[]) =>
    ids.map((id) => services.find((s) => s.id === id)?.name).filter(Boolean).join(', ');

  const dayAppts = appointments
    .filter((a) => a.date === date && a.status !== 'cancelled' && (!viewBarberId || a.barberId === viewBarberId))
    .sort((a, b) => a.time.localeCompare(b.time));
  const pending = dayAppts.filter((a) => a.status === 'scheduled').length;
  const doneCount = dayAppts.filter((a) => a.status === 'completed').length;
  const dayLabel = format(new Date(date + 'T00:00:00'), "EEEE, dd 'de' MMMM", { locale: ptBR });

  return (
    <div className="max-w-xl mx-auto p-4 md:p-8">
      <header className="text-center mb-5">
        <h2 className="text-2xl font-display font-bold text-slate-900 uppercase tracking-tight">Acompanhar Agenda</h2>
        <p className="text-sm text-slate-500 mt-1 capitalize">{dayLabel}</p>
      </header>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm mb-5 flex items-center justify-center gap-3 flex-wrap">
        <CalendarDays className="w-5 h-5 text-slate-400" />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600" />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" /> Agendamentos do dia</h3>
            <div className="flex gap-2 text-xs shrink-0">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium">{pending} agendados</span>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full font-medium">{doneCount} concluídos</span>
            </div>
          </div>
          {barbers.length > 0 && (
            <select value={viewBarberId} onChange={(e) => setViewBarberId(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600">
              <option value="">Todos os profissionais</option>
              {barbers.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
        </div>

        {dayAppts.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">
            <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" /> Nenhum agendamento neste dia.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dayAppts.map((a) => {
              const barber = barbers.find((b) => b.id === a.barberId);
              const done = a.status === 'completed';
              return (
                <li key={a.id} className={`flex items-center gap-3 px-5 py-3 ${done ? 'opacity-60' : ''}`}>
                  <div className="w-14 shrink-0 text-center">
                    <div className="text-sm font-bold text-slate-900">{a.time}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-mono font-bold tracking-widest text-slate-900">{codeOf(a)}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {!viewBarberId && barber ? `${barber.name}` : ''}
                      {a.serviceIds.length > 0 ? `${!viewBarberId && barber ? ' · ' : ''}${serviceNames(a.serviceIds)}` : ''}
                    </div>
                  </div>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full"><CheckCircle2 className="w-3.5 h-3.5" /> Concluído</span>
                  ) : (
                    <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">Agendado</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="px-5 py-3 text-[11px] text-slate-400 border-t border-slate-100">Cada agendamento é identificado por um código. Os nomes não são exibidos.</p>
      </div>
    </div>
  );
}

/** Lista de espera do cliente, com 2 abas: ver a fila (com códigos) e entrar na lista. */
function QueueSignup() {
  const { barbers, services, queue, addQueueEntry } = useBarberState();
  const { whatsappEnabled } = usePlatform();
  const unit = useCurrentUnit();
  const askPhone = unit ? whatsappEnabled(unit) : false;
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');

  const [subTab, setSubTab] = useState<'entrar' | 'fila'>('entrar');
  const [date, setDate] = useState(todayStr);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [barberId, setBarberId] = useState('');
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [viewBarberId, setViewBarberId] = useState('');
  const [done, setDone] = useState<{ position: number; code: string } | null>(null);

  const dayEntries = queue.filter((q) => q.date === date && q.status !== 'cancelled');

  // Fila exibida (aba "Ver a fila") segue o filtro de profissional.
  const viewBarber = barbers.find((b) => b.id === viewBarberId);
  const viewScoped = viewBarberId ? dayEntries.filter((q) => q.barberId === viewBarberId) : dayEntries;
  const viewWaiting = viewScoped.filter((q) => q.status === 'waiting');
  const viewAttended = viewScoped.filter((q) => q.status === 'done').length;

  const codeOf = (q: { code?: string; id: string }) => q.code ?? q.id.slice(0, 4).toUpperCase();

  const toggleService = (id: string) =>
    setServiceIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const price = serviceIds.reduce((sum, id) => sum + (services.find((s) => s.id === id)?.price ?? 0), 0);
    // Posição dentro da fila do profissional escolhido (ou geral).
    const scoped = barberId ? dayEntries.filter((q) => q.barberId === barberId) : dayEntries;
    const position = scoped.filter((q) => q.status === 'waiting').length + 1;
    const entry = addQueueEntry({ date, clientName: name.trim(), phone: phone.trim() || undefined, barberId: barberId || undefined, serviceIds, price });
    setDone({ position, code: entry.code });
  };

  const dayLabel = format(new Date(date + 'T00:00:00'), "EEEE, dd 'de' MMMM", { locale: ptBR });

  return (
    <div className="max-w-xl mx-auto p-4 md:p-8">
      <header className="text-center mb-5">
        <h2 className="text-2xl font-display font-bold text-slate-900 uppercase tracking-tight">Lista de Espera</h2>
        <p className="text-sm text-slate-500 mt-1 capitalize">{dayLabel}</p>
      </header>

      {/* Seletor de dia */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm mb-5 flex items-center justify-center gap-3 flex-wrap">
        <CalendarDays className="w-5 h-5 text-slate-400" />
        <span className="text-sm font-medium text-slate-700">Escolha o dia:</span>
        <input
          type="date"
          min={todayStr}
          value={date}
          onChange={(e) => { setDate(e.target.value); setDone(null); }}
          className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600"
        />
      </div>

      {/* Abas */}
      <div className="flex gap-2 mb-5 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => setSubTab('entrar')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-colors ${subTab === 'entrar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <User className="w-4 h-4" /> Entrar na lista
        </button>
        <button
          onClick={() => setSubTab('fila')}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg font-medium text-sm transition-colors ${subTab === 'fila' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <Users className="w-4 h-4" /> Ver a fila
        </button>
      </div>

      {/* Aba: Entrar na lista */}
      {subTab === 'entrar' ? (
        done ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="text-2xl font-display font-bold text-slate-900 mb-1">Você está na lista!</h2>
            <p className="text-slate-500 mb-4">
              Sua posição aproximada é <strong className="text-slate-900">#{done.position}</strong> em <span className="capitalize">{dayLabel}</span>.
            </p>
            <div className="inline-flex flex-col items-center bg-slate-50 border border-slate-200 rounded-xl px-8 py-4 mb-6">
              <span className="text-xs text-slate-500 flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5" /> Seu código</span>
              <span className="text-3xl font-display font-bold tracking-[0.2em] text-blue-600">{done.code}</span>
              <span className="text-[11px] text-slate-400 mt-1">Acompanhe sua posição pelo código na aba “Ver a fila”.</span>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setViewBarberId(barberId); setSubTab('fila'); }}
                className="flex-1 bg-brand-blue hover:opacity-90 text-white font-semibold py-3 px-4 rounded-lg transition-opacity"
              >
                Ver a fila
              </button>
              <button
                onClick={() => { setDone(null); setName(''); setPhone(''); setServiceIds([]); setBarberId(''); }}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-4 rounded-lg transition-colors"
              >
                Outra pessoa
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <label className="block">
              <span className="block text-sm font-medium text-slate-700 mb-1.5">Seu nome *</span>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
                <User className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: João da Silva"
                  className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none"
                  required
                />
              </div>
            </label>

            {askPhone && (
              <label className="block">
                <span className="block text-sm font-medium text-slate-700 mb-1.5">WhatsApp *</span>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
                  <Phone className="w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="flex-1 bg-transparent px-2 py-2.5 text-sm text-slate-900 focus:outline-none"
                    required
                  />
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">Usaremos para enviar lembretes por WhatsApp.</span>
              </label>
            )}

            {barbers.length > 0 && (
              <label className="block">
                <span className="block text-sm font-medium text-slate-700 mb-1.5">Profissional (opcional)</span>
                <select value={barberId} onChange={(e) => setBarberId(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600">
                  <option value="">Qualquer um</option>
                  {barbers.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </label>
            )}

            {services.length > 0 && (
              <div>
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

            <button type="submit" className="w-full bg-brand-red hover:opacity-90 text-white font-bold py-3 px-6 rounded-xl transition-opacity">
              Entrar na lista
            </button>
          </form>
        )
      ) : (
        /* Aba: Ver a fila (com códigos, sem nomes) */
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2 min-w-0">
                <Users className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{viewBarber ? `Fila de ${viewBarber.name}` : 'Fila do dia'}</span>
              </h3>
              <div className="flex gap-2 text-xs shrink-0">
                <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium">{viewWaiting.length} na fila</span>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full font-medium">{viewAttended} atendidos</span>
              </div>
            </div>
            {barbers.length > 0 && (
              <select value={viewBarberId} onChange={(e) => setViewBarberId(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600">
                <option value="">Todos os profissionais</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}
          </div>

          {viewWaiting.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              <Clock className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              Ninguém na fila ainda.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {viewWaiting.map((q, i) => {
                const barber = barbers.find((b) => b.id === q.barberId);
                const isMine = done?.code === q.code;
                return (
                  <li key={q.id} className={`flex items-center gap-3 px-5 py-3 ${isMine ? 'bg-blue-50' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${i === 0 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono font-bold tracking-widest text-slate-900 flex items-center gap-2">
                        {codeOf(q)}
                        {isMine && <span className="text-[10px] font-sans font-semibold text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded">você</span>}
                      </div>
                      <div className="text-xs text-slate-400">
                        {i === 0 ? 'Próximo da fila' : 'Aguardando'}
                        {!viewBarber && barber && ` · com ${barber.name}`}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="px-5 py-3 text-[11px] text-slate-400 border-t border-slate-100">
            Cada cliente é identificado por um código. Os nomes não são exibidos.
          </p>
        </div>
      )}
    </div>
  );
}
