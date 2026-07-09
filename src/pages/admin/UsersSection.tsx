import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowLeft, Check, ShieldCheck, User, Mail } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { PLATFORM_PERMISSIONS } from '../../data/permissions';
import type { PlatformUser, PlatformPermission } from '../../types';

type Mode = { kind: 'list' } | { kind: 'create' } | { kind: 'edit'; user: PlatformUser };

export function UsersSection() {
  const { users, roles, currentUser, addUser, updateUser, removeUser } = usePlatform();
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const roleName = (id?: string) => roles.find((r) => r.id === id)?.name;

  if (mode.kind === 'create') return <UserForm onClose={() => setMode({ kind: 'list' })} onSave={(d) => { addUser(d); setMode({ kind: 'list' }); }} />;
  if (mode.kind === 'edit') {
    const u = mode.user;
    return <UserForm user={u} onClose={() => setMode({ kind: 'list' })} onSave={(d) => { updateUser(u.id, d); setMode({ kind: 'list' }); }} />;
  }

  const superAdmins = users.filter((u) => u.isSuperAdmin).length;

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <button onClick={() => setMode({ kind: 'create' })} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
          <Plus className="w-5 h-5" /> Novo usuário
        </button>
      </div>

      <div className="@container bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="hidden @3xl:grid grid-cols-[2fr_2fr_2fr_auto] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Usuário</span>
          <span>E-mail</span>
          <span>Acesso</span>
          <span className="text-right">Ações</span>
        </div>
        <div className="divide-y divide-slate-100">
          {users.map((u) => {
            const isSelf = u.id === currentUser?.id;
            return (
              <div key={u.id} className="grid @3xl:grid-cols-[2fr_2fr_2fr_auto] gap-2 @3xl:gap-4 px-5 py-4 @3xl:items-center hover:bg-slate-50 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-slate-100 text-slate-600 rounded-lg flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{u.name}{isSelf && <span className="ml-2 text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">você</span>}</div>
                  </div>
                </div>
                <div className="text-sm text-slate-600 truncate">{u.email}</div>
                <div className="text-sm">
                  {u.isSuperAdmin ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3.5 h-3.5" /> Super admin
                    </span>
                  ) : u.roleId ? (
                    <span className="text-xs font-medium text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">{roleName(u.roleId) ?? 'Perfil removido'}</span>
                  ) : (
                    <span className="text-xs text-slate-500">{u.permissions.length} permissõe(s)</span>
                  )}
                </div>
                <div className="flex items-center gap-1 @3xl:justify-end">
                  <button onClick={() => setMode({ kind: 'edit', user: u })} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Editar"><Pencil className="w-4 h-4" /></button>
                  <button
                    onClick={() => {
                      if (isSelf) { alert('Você não pode excluir o próprio usuário.'); return; }
                      if (u.isSuperAdmin && superAdmins <= 1) { alert('Deve existir ao menos um super admin.'); return; }
                      if (confirm(`Excluir o usuário "${u.name}"?`)) removeUser(u.id);
                    }}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Excluir"
                  ><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const inputCls = 'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600';

function UserForm({ user, onClose, onSave }: { user?: PlatformUser; onClose: () => void; onSave: (data: Omit<PlatformUser, 'id'>) => void }) {
  const { currentUser, roles } = usePlatform();
  const canSetSuper = !!currentUser?.isSuperAdmin;

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState(user?.password ?? '123');
  const [isSuperAdmin, setIsSuperAdmin] = useState(user?.isSuperAdmin ?? false);
  const [roleId, setRoleId] = useState(user?.roleId ?? '');
  const [permissions, setPermissions] = useState<PlatformPermission[]>(user?.permissions ?? ['overview']);

  const selectedRole = roles.find((r) => r.id === roleId);
  const custom = roleId === '';
  const shownPerms = custom ? permissions : (selectedRole?.permissions ?? []);

  const toggle = (p: PlatformPermission) =>
    setPermissions((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onSave({
      name: name.trim(),
      email: email.trim(),
      password: password || '123',
      isSuperAdmin: canSetSuper ? isSuperAdmin : (user?.isSuperAdmin ?? false),
      roleId: custom ? undefined : roleId,
      permissions: custom ? permissions : [],
    });
  };

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onClose} className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
        <h2 className="text-xl font-semibold text-slate-900">{user ? `Editar: ${user.name}` : 'Novo usuário'}</h2>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm grid sm:grid-cols-2 gap-5">
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Nome *</span>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <User className="w-4 h-4 text-slate-400" />
            <input value={name} onChange={(e) => setName(e.target.value)} className="flex-1 bg-transparent px-2 py-2.5 text-sm focus:outline-none" required />
          </div>
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">E-mail *</span>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 focus-within:border-blue-600">
            <Mail className="w-4 h-4 text-slate-400" />
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1 bg-transparent px-2 py-2.5 text-sm focus:outline-none" required />
          </div>
        </label>
        <label className="block">
          <span className="block text-sm font-medium text-slate-700 mb-1.5">Senha</span>
          <input type="text" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} placeholder="123" />
        </label>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h3 className="font-semibold text-slate-900 mb-1">Acesso</h3>
        <p className="text-sm text-slate-500 mb-4">Atribua um perfil ou defina permissões personalizadas.</p>

        {canSetSuper && (
          <label className="flex items-center gap-2 mb-4 cursor-pointer">
            <input type="checkbox" checked={isSuperAdmin} onChange={(e) => setIsSuperAdmin(e.target.checked)} className="rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
            <span className="font-medium text-slate-800 flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-amber-600" /> Super admin (acesso total)</span>
          </label>
        )}

        <div className={isSuperAdmin ? 'opacity-40 pointer-events-none' : ''}>
          <label className="block mb-4">
            <span className="block text-sm font-medium text-slate-700 mb-1.5">Perfil</span>
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)} className={inputCls}>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
              <option value="">Personalizado</option>
            </select>
          </label>

          <span className="block text-sm font-medium text-slate-700 mb-2">
            Permissões {custom ? '(personalizadas)' : `(do perfil ${selectedRole?.name ?? ''})`}
          </span>
          <div className={`grid sm:grid-cols-2 gap-2 ${custom ? '' : 'opacity-70 pointer-events-none'}`}>
            {PLATFORM_PERMISSIONS.map((p) => {
              const checked = isSuperAdmin || shownPerms.includes(p.key);
              return (
                <label key={p.key} className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${custom ? 'cursor-pointer' : ''} ${checked ? 'border-blue-200 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                  <input type="checkbox" checked={checked} onChange={() => custom && toggle(p.key)} disabled={!custom} className="rounded border-slate-300 text-blue-600 focus:ring-blue-600" />
                  <span className="text-sm text-slate-700">{p.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-lg font-medium text-slate-600 hover:bg-slate-100">Cancelar</button>
        <button type="submit" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm">
          <Check className="w-4 h-4" /> {user ? 'Salvar' : 'Criar usuário'}
        </button>
      </div>
    </form>
  );
}
