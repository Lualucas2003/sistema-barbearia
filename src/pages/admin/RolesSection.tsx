import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowLeft, Check, ShieldHalf } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { PLATFORM_PERMISSIONS } from '../../data/permissions';
import type { PlatformRole, PlatformPermission } from '../../types';

type Mode = { kind: 'list' } | { kind: 'create' } | { kind: 'edit'; role: PlatformRole };

const labelOf = (k: PlatformPermission) => PLATFORM_PERMISSIONS.find((p) => p.key === k)?.label ?? k;

export function RolesSection() {
  const { roles, users, addRole, updateRole, removeRole } = usePlatform();
  const [mode, setMode] = useState<Mode>({ kind: 'list' });

  if (mode.kind === 'create') return <RoleForm onClose={() => setMode({ kind: 'list' })} onSave={(d) => { addRole(d); setMode({ kind: 'list' }); }} />;
  if (mode.kind === 'edit') {
    const r = mode.role;
    return <RoleForm role={r} onClose={() => setMode({ kind: 'list' })} onSave={(d) => { updateRole(r.id, d); setMode({ kind: 'list' }); }} />;
  }

  const usersOf = (roleId: string) => users.filter((u) => u.roleId === roleId).length;

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500 -mt-2">
        Perfis são conjuntos de permissões reutilizáveis. Atribua um perfil aos usuários em <strong>Usuários</strong>.
      </p>

      <div className="flex justify-end">
        <button onClick={() => setMode({ kind: 'create' })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
          <Plus className="w-5 h-5" /> Novo perfil
        </button>
      </div>

      {roles.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-slate-500">
          <ShieldHalf className="w-9 h-9 mx-auto mb-3 text-slate-300" /> Nenhum perfil criado.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((r) => {
            const count = usersOf(r.id);
            return (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0">
                      <ShieldHalf className="w-4 h-4" />
                    </div>
                    <h3 className="font-bold text-slate-900 truncate">{r.name}</h3>
                  </div>
                  <div className="flex gap-0.5 shrink-0">
                    <button onClick={() => setMode({ kind: 'edit', role: r })} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => { if (confirm(`Excluir o perfil "${r.name}"? Usuários ficarão sem perfil.`)) removeRole(r.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 flex-1">
                  {r.permissions.length === 0 ? (
                    <span className="text-xs text-slate-400">Sem permissões</span>
                  ) : (
                    r.permissions.map((p) => (
                      <span key={p} className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{labelOf(p)}</span>
                    ))
                  )}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-400">
                  {count} {count === 1 ? 'usuário' : 'usuários'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RoleForm({ role, onClose, onSave }: { role?: PlatformRole; onClose: () => void; onSave: (data: Omit<PlatformRole, 'id'>) => void }) {
  const [name, setName] = useState(role?.name ?? '');
  const [permissions, setPermissions] = useState<PlatformPermission[]>(role?.permissions ?? ['overview']);

  const toggle = (p: PlatformPermission) =>
    setPermissions((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), permissions });
  };

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
        <h2 className="text-xl font-semibold text-slate-900">{role ? `Editar perfil: ${role.name}` : 'Novo perfil'}</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <label className="block mb-5">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Nome do perfil *</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Gerente" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600" autoFocus required />
        </label>

        <span className="block text-sm font-medium text-slate-700 mb-2">Permissões</span>
        <div className="grid sm:grid-cols-2 gap-2">
          {PLATFORM_PERMISSIONS.map((p) => {
            const checked = permissions.includes(p.key);
            return (
              <label key={p.key} className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${checked ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                <input type="checkbox" checked={checked} onChange={() => toggle(p.key)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
                <span className="text-sm text-slate-700">{p.label}</span>
              </label>
            );
          })}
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
