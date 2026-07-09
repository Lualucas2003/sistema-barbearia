import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { useCurrentUnit } from '../context/UnitContext';
import { usePlatform } from '../context/PlatformContext';
import { brl } from '../data/billing';
import { Trash2, Lock, Info } from 'lucide-react';

export function TeamPage() {
  const { barbers, appointments, roles, addBarber, updateBarber, removeBarber } = useBarberState();
  const { manageTeam } = useUnitAuth();
  const unit = useCurrentUnit();
  const { conditions = [] } = usePlatform();

  // Condições de cobrança que dependem do nº de barbeiros e valem para esta unidade.
  const barberConditions = conditions.filter(
    (c) =>
      c.metric === 'barbers' &&
      (!c.requiresModules?.length || c.requiresModules.some((m) => unit?.modules.includes(m))),
  );

  const [newBarberName, setNewBarberName] = useState('');
  const [newBarberPhotoUrl, setNewBarberPhotoUrl] = useState('');
  const [newBarberEmail, setNewBarberEmail] = useState('');
  const [newBarberPassword, setNewBarberPassword] = useState('123');
  const [newBarberRoleId, setNewBarberRoleId] = useState('');

  const handleAddBarber = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBarberName) {
      addBarber({
        name: newBarberName,
        photoUrl:
          newBarberPhotoUrl ||
          'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=200&h=200',
        email: newBarberEmail.trim() || undefined,
        password: newBarberPassword || '123',
        roleId: newBarberRoleId || undefined,
      });
      setNewBarberName('');
      setNewBarberPhotoUrl('');
      setNewBarberEmail('');
      setNewBarberPassword('123');
      setNewBarberRoleId('');
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-10">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight">Equipe</h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Cadastre profissionais e acompanhe o desempenho.</p>
      </header>

      {!manageTeam && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 mb-6 text-sm text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4" /> Somente leitura — apenas o dono pode gerenciar a equipe.
        </div>
      )}

      {barberConditions.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-6 text-sm text-blue-900 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-blue-500" />
          <div className="space-y-1.5">
            <p className="font-semibold">Como funciona a cobrança por barbeiro</p>
            {barberConditions.map((c) => {
              const extra = Math.max(0, barbers.length - c.freeUpTo);
              return (
                <p key={c.id}>
                  Até <strong>{c.freeUpTo}</strong> {c.freeUpTo === 1 ? 'barbeiro' : 'barbeiros'} sem custo. A partir daí,
                  cada novo barbeiro cadastrado soma <strong>{brl(c.pricePerExtra)}/mês</strong> à mensalidade da unidade.
                  {' '}Você tem <strong>{barbers.length}</strong> {barbers.length === 1 ? 'barbeiro' : 'barbeiros'} —{' '}
                  {extra > 0 ? (
                    <>cobrança extra atual de <strong>{brl(extra * c.pricePerExtra)}/mês</strong> ({extra} excedente{extra > 1 ? 's' : ''}).</>
                  ) : (
                    <>nenhuma cobrança extra por enquanto.</>
                  )}
                </p>
              );
            })}
          </div>
        </div>
      )}

      {manageTeam && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm">
        <h3 className="font-semibold text-slate-900 mb-4">Novo Funcionário</h3>
        <form onSubmit={handleAddBarber} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              placeholder="Nome do funcionário"
              value={newBarberName}
              onChange={(e) => setNewBarberName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
              required
            />
            <input
              type="url"
              placeholder="URL da foto (opcional)"
              value={newBarberPhotoUrl}
              onChange={(e) => setNewBarberPhotoUrl(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
            />
            <input
              type="email"
              placeholder="E-mail de login"
              value={newBarberEmail}
              onChange={(e) => setNewBarberEmail(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
            />
            <input
              type="text"
              placeholder="Senha (padrão 123)"
              value={newBarberPassword}
              onChange={(e) => setNewBarberPassword(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
            />
            <select
              value={newBarberRoleId}
              onChange={(e) => setNewBarberRoleId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
            >
              <option value="">Perfil de acesso (opcional)</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Cadastrar
          </button>
        </form>
      </div>
      )}

      <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
        {barbers.map((barber) => {
          const barberCutCount = appointments.filter((a) => a.barberId === barber.id && a.status === 'scheduled').length;
          const barberRevenue = appointments
            .filter((a) => a.barberId === barber.id && a.status === 'scheduled')
            .reduce((sum, a) => sum + a.price, 0);

          return (
            <div key={barber.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col items-center shadow-sm relative group">
              {manageTeam && (
                <button
                  onClick={() => removeBarber(barber.id)}
                  className="absolute top-3 right-3 p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  title="Remover funcionário"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <img src={barber.photoUrl} alt={barber.name} className="w-20 h-20 rounded-full object-cover mb-4 border-2 border-white shadow-sm" />
              <h3 className="text-lg font-bold text-slate-900 mb-0.5">{barber.name}</h3>
              {barber.email && <p className="text-xs text-slate-400 mb-1 truncate max-w-full">{barber.email}</p>}
              {manageTeam ? (
                <select
                  value={barber.roleId ?? ''}
                  onChange={(e) => updateBarber(barber.id, { roleId: e.target.value || undefined })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-600 mt-1"
                  title="Perfil de acesso"
                >
                  <option value="">Sem perfil</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              ) : (
                barber.roleId && <span className="text-[11px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">{roles.find((r) => r.id === barber.roleId)?.name}</span>
              )}
              <div className="w-full mt-4 flex gap-2 pt-4 border-t border-slate-100">
                <div className="flex-1 bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
                  <div className="text-xl font-bold text-slate-900">{barberCutCount}</div>
                  <div className="text-[10px] uppercase text-slate-500 font-medium mt-1">Serviços</div>
                </div>
                <div className="flex-1 bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
                  <div className="text-sm font-bold text-blue-600 mt-1">
                    R$ {barberRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </div>
                  <div className="text-[10px] uppercase text-slate-500 font-medium mt-1">Total (R$)</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
