import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Zap, SlidersHorizontal } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MODULES, getModule, type ModuleDef } from '../../data/modules';
import { brl } from '../../data/billing';
import type { Automation, Condition, ConditionMetric, ModuleKey } from '../../types';

/** Métricas disponíveis para uma condição de cobrança. */
const METRICS: { value: ConditionMetric; label: string; unit: string }[] = [
  { value: 'barbers', label: 'Nº de barbeiros (equipe)', unit: 'barbeiro' },
  { value: 'services', label: 'Nº de serviços', unit: 'serviço' },
];
const metricLabel = (m: ConditionMetric) => METRICS.find((x) => x.value === m)?.label ?? m;
const metricUnit = (m: ConditionMetric) => METRICS.find((x) => x.value === m)?.unit ?? 'item';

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
        Módulos fixos da plataforma e a categoria <strong>Automação</strong>, que você cadastra abaixo. Defina um
        <strong> preço/mês</strong> para tornar um módulo pago (somado à mensalidade da unidade que o liberar). Você libera os
        módulos e contrata as automações por unidade na seção <strong>Unidades</strong>.
      </p>

      {groups.map((group) => (
        <section key={group}>
          <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">{group}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.filter((m) => m.group === group).map((mod) => (
              <React.Fragment key={mod.key}>
                <ModuleCard mod={mod} count={usage.get(mod.key) ?? 0} />
              </React.Fragment>
            ))}
          </div>
        </section>
      ))}

      <AutomationCategory />

      <ConditionsCategory />
    </div>
  );
}

/** Card de um módulo fixo com edição do preço/mês (0 = grátis). */
function ModuleCard({ mod, count }: { mod: ModuleDef; count: number }) {
  const { modulePrices, setModulePrice } = usePlatform();
  const Icon = mod.icon;
  const price = modulePrices[mod.key] ?? 0;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEdit = () => {
    setDraft(price > 0 ? price.toString() : '');
    setEditing(true);
  };
  const save = () => {
    setModulePrice(mod.key, parseFloat(draft) || 0);
    setEditing(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center">
          <Icon className="w-5 h-5" />
        </div>
        <h3 className="font-semibold text-slate-900">{mod.label}</h3>
      </div>
      <p className="text-sm text-slate-500 mb-4 flex-1">{mod.description}</p>

      <div className="flex items-center justify-between gap-2 mb-3">
        {editing ? (
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">R$</span>
              <input
                type="number" min="0" step="0.01" autoFocus value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
                placeholder="0,00"
                className="w-28 bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2 py-1.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <button onClick={save} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
            <button onClick={() => setEditing(false)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <button onClick={startEdit} className="group flex items-center gap-1.5 text-left" title="Editar preço">
            {price > 0 ? (
              <span className="font-bold text-slate-900">{brl(price)}<span className="text-xs font-normal text-slate-400">/mês</span></span>
            ) : (
              <span className="text-sm font-medium text-slate-400">Grátis</span>
            )}
            <Pencil className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600" />
          </button>
        )}
      </div>

      <span className={`inline-block text-xs font-medium px-2.5 py-1 rounded-full self-start ${count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
        Ativo em {count} {count === 1 ? 'unidade' : 'unidades'}
      </span>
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
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-4 grid md:grid-cols-[1.2fr_2fr_0.8fr_auto] gap-3 md:items-end">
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

/** Resumo legível de uma condição: "R$ 5,00 por barbeiro acima de 2". */
function conditionSummary(c: Condition): string {
  return `${brl(c.pricePerExtra)} por ${metricUnit(c.metric)} acima de ${c.freeUpTo}`;
}

function ConditionsCategory() {
  const { conditions, units, addCondition, updateCondition, removeCondition } = usePlatform();

  const blank = { name: '', metric: 'barbers' as ConditionMetric, freeUpTo: '2', pricePerExtra: '', requiresModules: [] as ModuleKey[] };
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState(blank);

  const toFields = (c: Condition) => ({
    name: c.name,
    metric: c.metric,
    freeUpTo: c.freeUpTo.toString(),
    pricePerExtra: c.pricePerExtra.toString(),
    requiresModules: c.requiresModules ?? [],
  });
  const toPayload = (f: typeof blank): Omit<Condition, 'id'> => ({
    name: f.name.trim(),
    metric: f.metric,
    freeUpTo: Math.max(0, parseInt(f.freeUpTo, 10) || 0),
    pricePerExtra: parseFloat(f.pricePerExtra) || 0,
    requiresModules: f.requiresModules.length ? f.requiresModules : undefined,
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.pricePerExtra) return;
    addCondition(toPayload(form));
    setForm(blank);
  };
  const startEdit = (c: Condition) => { setEditingId(c.id); setEdit(toFields(c)); };
  const saveEdit = () => {
    if (!editingId || !edit.name.trim() || !edit.pricePerExtra) return;
    updateCondition(editingId, toPayload(edit));
    setEditingId(null);
  };

  return (
    <section>
      <h2 className="text-xs font-semibold text-violet-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <SlidersHorizontal className="w-4 h-4" /> Condições de cobrança
      </h2>
      <p className="text-sm text-slate-500 mb-4 -mt-1">
        Cobra um valor extra por item que exceder um limite (ex.: <strong>R$ 5 por barbeiro acima de 2</strong>). O valor é
        somado à mensalidade da unidade automaticamente, conforme a equipe/serviços cadastrados.
      </p>

      {/* Formulário de cadastro */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-4 space-y-3">
        <div className="grid lg:grid-cols-[1.4fr_1.4fr_0.8fr_0.9fr_auto] gap-3 lg:items-end">
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Nome</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Barbeiro adicional" className={inputCls} required />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Métrica</span>
            <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value as ConditionMetric })} className={inputCls}>
              {METRICS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Incluso grátis</span>
            <input type="number" min="0" step="1" value={form.freeUpTo} onChange={(e) => setForm({ ...form, freeUpTo: e.target.value })} placeholder="2" className={inputCls} />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-600 mb-1.5">Por excedente (R$)</span>
            <input type="number" min="0" step="0.01" value={form.pricePerExtra} onChange={(e) => setForm({ ...form, pricePerExtra: e.target.value })} placeholder="5,00" className={inputCls} required />
          </label>
          <button type="submit" className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors">
            <Plus className="w-4 h-4" /> Adicionar
          </button>
        </div>
        <ModuleGate value={form.requiresModules} onChange={(mods) => setForm({ ...form, requiresModules: mods })} />
      </form>

      {/* Lista de condições */}
      {conditions.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500">
          <SlidersHorizontal className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          Nenhuma condição cadastrada ainda.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {conditions.map((c) => {
            const editing = editingId === c.id;
            const count = units.filter((u) => !c.requiresModules?.length || c.requiresModules.some((m) => u.modules.includes(m))).length;
            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col">
                {editing ? (
                  <div className="space-y-2 flex-1">
                    <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={inputCls} />
                    <select value={edit.metric} onChange={(e) => setEdit({ ...edit, metric: e.target.value as ConditionMetric })} className={inputCls}>
                      {METRICS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" min="0" step="1" value={edit.freeUpTo} onChange={(e) => setEdit({ ...edit, freeUpTo: e.target.value })} className={inputCls} placeholder="Incluso grátis" />
                      <input type="number" min="0" step="0.01" value={edit.pricePerExtra} onChange={(e) => setEdit({ ...edit, pricePerExtra: e.target.value })} className={inputCls} placeholder="Por excedente" />
                    </div>
                    <ModuleGate value={edit.requiresModules} onChange={(mods) => setEdit({ ...edit, requiresModules: mods })} />
                    <div className="flex gap-1 justify-end pt-1">
                      <button onClick={saveEdit} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg"><Check className="w-4 h-4" /></button>
                      <button onClick={() => setEditingId(null)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 bg-violet-50 text-violet-600 rounded-lg flex items-center justify-center shrink-0">
                          <SlidersHorizontal className="w-4 h-4" />
                        </div>
                        <h3 className="font-semibold text-slate-900 truncate">{c.name}</h3>
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        <button onClick={() => startEdit(c)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Editar"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => { if (confirm(`Excluir a condição "${c.name}"?`)) removeCondition(c.id); }} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Excluir"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 flex-1">{conditionSummary(c)}</p>
                    <p className="text-xs text-slate-400 mt-1">Métrica: {metricLabel(c.metric)}</p>
                    {c.requiresModules?.length ? (
                      <p className="text-xs text-slate-400 mt-1">
                        Só com: {c.requiresModules.map((m) => getModule(m)?.short ?? m).join(', ')}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400 mt-1">Aplica em todas as unidades</p>
                    )}
                    <div className="flex items-center justify-end mt-3 pt-3 border-t border-slate-100">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                        {count} {count === 1 ? 'unidade elegível' : 'unidades elegíveis'}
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

/** Seletor opcional de módulos exigidos por uma condição (chips). */
function ModuleGate({ value, onChange }: { value: ModuleKey[]; onChange: (mods: ModuleKey[]) => void }) {
  const toggle = (key: ModuleKey) =>
    onChange(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div>
      <span className="block text-xs font-medium text-slate-600 mb-1.5">Exigir módulo (opcional — vazio = todas as unidades)</span>
      <div className="flex flex-wrap gap-1.5">
        {MODULES.map((m) => {
          const on = value.includes(m.key);
          return (
            <button key={m.key} type="button" onClick={() => toggle(m.key)}
              className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${on ? 'border-violet-300 bg-violet-50 text-violet-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
              {m.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 text-sm focus:outline-none focus:border-blue-600';
