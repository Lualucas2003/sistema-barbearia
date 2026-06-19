import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Zap } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MODULES } from '../../data/modules';
import { brl } from '../../data/billing';
import type { Automation } from '../../types';

/** Catálogo de módulos fixos + categoria Automação (gerenciável). */
export function ModulesSection() {
  const { units } = usePlatform();

  const usage = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of units) for (const m of u.modules) map.set(m, (map.get(m) ?? 0) + 1);
    return map;
  }, [units]);

  const groups = ['Operação', 'Gestão'] as const;

  return (
    <div className="space-y-8">
      <p className="text-sm text-slate-500 -mt-2">
        Módulos fixos da plataforma e a categoria <strong>Automação</strong>, que você cadastra abaixo. Você libera os
        módulos e contrata as automações por unidade na seção <strong>Unidades</strong>.
      </p>

      {groups.map((group) => (
        <section key={group}>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">{group}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.filter((m) => m.group === group).map((mod) => {
              const Icon = mod.icon;
              const count = usage.get(mod.key) ?? 0;
              return (
                <div key={mod.key} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-slate-900">{mod.label}</h3>
                  </div>
                  <p className="text-sm text-slate-500 mb-4">{mod.description}</p>
                  <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full ${count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    Ativo em {count} {count === 1 ? 'unidade' : 'unidades'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <AutomationCategory />
    </div>
  );
}

function AutomationCategory() {
  const { automations, units, addAutomation, updateAutomation, removeAutomation } = usePlatform();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState({ name: '', description: '', price: '' });

  const usageCount = (id: string) => units.filter((u) => u.automationIds?.includes(id)).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price) return;
    addAutomation({ name: name.trim(), description: description.trim(), price: parseFloat(price) });
    setName('');
    setDescription('');
    setPrice('');
  };

  const startEdit = (a: Automation) => {
    setEditingId(a.id);
    setEdit({ name: a.name, description: a.description, price: a.price.toString() });
  };

  const saveEdit = () => {
    if (!editingId || !edit.name.trim() || !edit.price) return;
    updateAutomation(editingId, {
      name: edit.name.trim(),
      description: edit.description.trim(),
      price: parseFloat(edit.price),
    });
    setEditingId(null);
  };

  return (
    <section>
      <h2 className="text-xs font-semibold text-amber-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <Zap className="w-4 h-4" /> Automação
      </h2>

      {/* Formulário de cadastro */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-4 grid sm:grid-cols-[1.2fr_2fr_0.8fr_auto] gap-3 sm:items-end">
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Nome</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Lembrete por WhatsApp" className={inputCls} required />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Descrição curta</span>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="O que a automação faz" className={inputCls} />
        </label>
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 mb-1.5">Preço/mês (R$)</span>
          <input type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="49,90" className={inputCls} required />
        </label>
        <button type="submit" className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors">
          <Plus className="w-4 h-4" /> Adicionar
        </button>
      </form>

      {/* Lista de automações */}
      {automations.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500">
          <Zap className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Nenhuma automação cadastrada ainda.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {automations.map((a) => {
            const count = usageCount(a.id);
            const editing = editingId === a.id;
            return (
              <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col">
                {editing ? (
                  <div className="space-y-2 flex-1">
                    <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={inputCls} />
                    <input value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} className={inputCls} />
                    <input type="number" min="0" step="0.01" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} className={inputCls} />
                    <div className="flex gap-1 justify-end pt-1">
                      <button onClick={saveEdit} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditingId(null)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center shrink-0">
                          <Zap className="w-4 h-4" />
                        </div>
                        <h3 className="font-semibold text-slate-900 truncate">{a.name}</h3>
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        <button onClick={() => startEdit(a)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                        <button
                          onClick={() => { if (confirm(`Excluir a automação "${a.name}"?`)) removeAutomation(a.id); }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"
                        ><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-500 flex-1">{a.description || '—'}</p>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                      <span className="font-bold text-slate-900">{brl(a.price)}<span className="text-xs font-normal text-slate-400">/mês</span></span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {count} {count === 1 ? 'unidade' : 'unidades'}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-600';
