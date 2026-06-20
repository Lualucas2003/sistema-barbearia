import React, { useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { useCurrentUnit } from '../context/UnitContext';
import { ShieldHalf, Plus, Pencil, Trash2, ArrowLeft, Check, Lock, Eye, Tag, Users } from 'lucide-react';
import { orderModules } from '../data/modules';
import type { UnitRole, ModuleKey } from '../types';

export function UnitPermissionsPage() {
  const { roles, barbers, addRole, updateRole, removeRole } = useBarberState();
  const { isOwner } = useUnitAuth();
  const unit = useCurrentUnit();
  const unitModules = unit?.modules ?? [];

  const [mode, setMode] = useState<{ kind: 'list' } | { kind: 'create' } | { kind: 'edit'; role: UnitRole }>({ kind: 'list' });

  if (!isOwner) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4" /> Apenas o administrador da unidade gerencia perfis e permissões.
        </div>
      </div>
    );
  }

  if (mode.kind === 'create') return <RoleForm unitModules={unitModules} onClose={() => setMode({ kind: 'list' })} onSave={(d) => { addRole(d); setMode({ kind: 'list' }); }} />;
  if (mode.kind === 'edit') {
    const r = mode.role;
    return <RoleForm role={r} unitModules={unitModules} onClose={() => setMode({ kind: 'list' })} onSave={(d) => { updateRole(r.id, d); setMode({ kind: 'list' }); }} />;
  }

  const usersOf = (roleId: string) => barbers.filter((b) => b.roleId === roleId).length;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <ShieldHalf className="w-7 h-7 text-blue-600" /> Perfis e Permissões
          </h1>
          <p className="text-sm md:text-base text-slate-500 mt-1">Defina o que cada perfil de profissional pode acessar. Atribua o perfil em <strong>Equipe</strong>.</p>
        </div>
        <button onClick={() => setMode({ kind: 'create' })} className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
          <Plus className="w-5 h-5" /> Novo perfil
        </button>
      </header>

      {roles.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-slate-500">
          <ShieldHalf className="w-9 h-9 mx-auto mb-3 text-slate-300" /> Nenhum perfil criado.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((r) => {
            const count = usersOf(r.id);
            return (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="font-bold text-slate-900 truncate">{r.name}</h3>
                  <div className="flex gap-0.5 shrink-0">
                    <button onClick={() => setMode({ kind: 'edit', role: r })} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => { if (confirm(`Excluir o perfil "${r.name}"? Profissionais ficam sem perfil.`)) removeRole(r.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {orderModules(r.modules).map((m) => (
                    <span key={m.key} className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{m.short}</span>
                  ))}
                  {r.modules.length === 0 && <span className="text-xs text-slate-400">Sem módulos</span>}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] mb-3">
                  {r.viewAll && <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded"><Eye className="w-3 h-3" /> Vê todos</span>}
                  {r.editServices && <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 px-2 py-0.5 rounded"><Tag className="w-3 h-3" /> Edita serviços</span>}
                  {r.manageTeam && <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded"><Users className="w-3 h-3" /> Gerencia equipe</span>}
                </div>
                <div className="mt-auto pt-3 border-t border-slate-100 text-xs text-slate-400">{count} {count === 1 ? 'profissional' : 'profissionais'}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const inputCls = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

function RoleForm({ role, unitModules, onClose, onSave }: { role?: UnitRole; unitModules: ModuleKey[]; onClose: () => void; onSave: (data: Omit<UnitRole, 'id'>) => void }) {
  const [name, setName] = useState(role?.name ?? '');
  const [modules, setModules] = useState<ModuleKey[]>(role?.modules ?? []);
  const [viewAll, setViewAll] = useState(role?.viewAll ?? false);
  const [editServices, setEditServices] = useState(role?.editServices ?? false);
  const [manageTeam, setManageTeam] = useState(role?.manageTeam ?? false);

  const toggle = (m: ModuleKey) => setModules((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  // Só faz sentido oferecer os módulos que a unidade tem (exceto o próprio "permissoes", que é só do admin).
  const choices = orderModules(unitModules.filter((m) => m !== 'permissoes'));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), modules, viewAll, editServices, manageTeam });
  };

  const Flag = ({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc: string }) => (
    <label className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${checked ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-xs text-slate-500">{desc}</span>
      </span>
    </label>
  );

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
        <h2 className="text-xl font-semibold text-slate-900">{role ? `Editar perfil: ${role.name}` : 'Novo perfil'}</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <label className="block mb-5">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Nome do perfil *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Profissional" className={inputCls} autoFocus required />
        </label>

        <span className="block text-sm font-medium text-slate-700 mb-2">Módulos visíveis</span>
        <div className="grid sm:grid-cols-2 gap-2 mb-6">
          {choices.map((m) => {
            const checked = modules.includes(m.key);
            const Icon = m.icon;
            return (
              <label key={m.key} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${checked ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="checkbox" checked={checked} onChange={() => toggle(m.key)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
                <Icon className="w-4 h-4 text-slate-500" />
                <span className="text-sm text-slate-700">{m.label}</span>
              </label>
            );
          })}
          {choices.length === 0 && <p className="text-sm text-slate-400">A unidade não tem módulos liberados.</p>}
        </div>

        <span className="block text-sm font-medium text-slate-700 mb-2">Capacidades</span>
        <div className="grid sm:grid-cols-3 gap-3">
          <Flag checked={viewAll} onChange={setViewAll} label="Ver todos" desc="Vê dados de todos os profissionais (não só os próprios)." />
          <Flag checked={editServices} onChange={setEditServices} label="Editar serviços" desc="Pode criar e alterar serviços." />
          <Flag checked={manageTeam} onChange={setManageTeam} label="Gerenciar equipe" desc="Pode cadastrar e remover profissionais." />
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-lg font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
        <button type="submit" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm">
          <Check className="w-4 h-4" /> {role ? 'Salvar' : 'Criar perfil'}
        </button>
      </div>
    </form>
  );
}
