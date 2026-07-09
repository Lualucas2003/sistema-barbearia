import React, { useState } from 'react';
import { Plus, Pencil, Trash2, LogIn, Search, Building2, Instagram, MapPin, Link2, Copy, ExternalLink, X, Check, Store, PlayCircle } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { MODULES, orderModules } from '../../data/modules';
import { brl, defaultBilling, effectiveMonthly, discountAmount, discountScopeLabel } from '../../data/billing';
import { getTheme } from '../../data/themes';
import { slugify } from '../../data/store';
import { UnitEditor } from './UnitEditor';
import type { Unit } from '../../types';

type Mode = { kind: 'list' } | { kind: 'create' } | { kind: 'edit'; unit: Unit };

export function UnitsSection() {
  const { units, removeUnit, enterUnit, automationsTotal, moduleAddonsTotal, conditionsTotal } = usePlatform();
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const [query, setQuery] = useState('');
  const [link, setLink] = useState<{ unit: Unit; kind: 'cliente' | 'barbearia' } | null>(null);

  if (mode.kind === 'create') return <UnitEditor onClose={() => setMode({ kind: 'list' })} />;
  if (mode.kind === 'edit') return <UnitEditor unit={mode.unit} onClose={() => setMode({ kind: 'list' })} />;

  const filtered = units.filter((u) =>
    (u.name + ' ' + (u.tagline ?? '')).toLowerCase().includes(query.toLowerCase()),
  );

  // Unidade de demonstração: pela flag `demo` (ou pelo id, p/ registros antigos).
  const demoUnit = units.find((u) => u.demo || u.id === 'unidade-demo');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar unidade..."
            className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-blue-600 shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => demoUnit && enterUnit(demoUnit.id)}
            disabled={!demoUnit}
            title={demoUnit ? `Acessar ${demoUnit.name}` : 'Nenhuma unidade de demonstração cadastrada'}
            className="flex items-center justify-center gap-2 bg-white border border-emerald-300 text-emerald-700 hover:bg-emerald-50 disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white disabled:cursor-not-allowed px-4 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
          >
            <PlayCircle className="w-5 h-5" />
            Acessar demo
          </button>
          <button
            onClick={() => setMode({ kind: 'create' })}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm"
          >
            <Plus className="w-5 h-5" />
            Adicionar nova
          </button>
        </div>
      </div>

      <div className="@container bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {/* Cabeçalho da tabela (telas largas) */}
        <div className="hidden @5xl:grid grid-cols-[1.8fr_1.8fr_1.2fr_auto] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Unidade</span>
          <span>Módulos liberados</span>
          <span>Plano</span>
          <span className="text-right">Ações</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Building2 className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            {units.length === 0 ? 'Nenhuma unidade criada. Clique em "Adicionar nova".' : 'Nenhuma unidade encontrada.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((unit) => {
              const billing = unit.billing ?? defaultBilling();
              const autoTotal = automationsTotal(unit) + moduleAddonsTotal(unit) + conditionsTotal(unit);
              const off = discountAmount(billing.monthlyFee + autoTotal, billing.discount);
              return (
              <div
                key={unit.id}
                className="grid @5xl:grid-cols-[1.8fr_1.8fr_1.2fr_auto] gap-2 @5xl:gap-4 px-5 py-4 @5xl:items-center hover:bg-slate-50 transition-colors"
              >
                {/* Unidade */}
                <div className="flex items-center gap-3 min-w-0">
                  {unit.logoUrl ? (
                    <img src={unit.logoUrl} alt={unit.name} className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 text-white" style={{ background: getTheme(unit.themeId).primary }}>
                      <Building2 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{unit.name}</div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {unit.tagline && <span className="truncate">{unit.tagline}</span>}
                      {unit.location?.latitude != null && <MapPin className="w-3 h-3 text-slate-400 shrink-0" />}
                      {unit.instagram && (
                        <span className="inline-flex items-center gap-0.5 text-slate-400"><Instagram className="w-3 h-3" />@{unit.instagram}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Módulos */}
                <div className="flex flex-wrap gap-1.5">
                  {unit.modules.length === 0 ? (
                    <span className="text-xs text-slate-400">Nenhum módulo</span>
                  ) : (
                    orderModules(unit.modules).map((m) => (
                      <span key={m.key} className="inline-flex items-center text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {m.short}
                      </span>
                    ))
                  )}
                  <span className="text-[11px] text-slate-400 ml-1 self-center">
                    {unit.modules.length}/{MODULES.length}
                  </span>
                </div>

                {/* Plano */}
                <div className="text-sm">
                  <div className="font-semibold text-slate-900">{brl(effectiveMonthly(billing, autoTotal))}<span className="text-xs font-normal text-slate-400">/mês</span></div>
                  {off > 0 ? (
                    <div className="text-[11px] text-emerald-600">Desconto · {discountScopeLabel(billing.discount)}</div>
                  ) : autoTotal > 0 ? (
                    <div className="text-[11px] text-amber-600">inclui automações</div>
                  ) : (
                    <div className="text-[11px] text-slate-400">Implant. {brl(billing.setupFee)}</div>
                  )}
                </div>

                {/* Ações */}
                <div className="flex flex-wrap items-center gap-1 @5xl:justify-end mt-2 @5xl:mt-0">
                  <button
                    onClick={() => enterUnit(unit.id)}
                    disabled={unit.modules.length === 0}
                    className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 disabled:text-slate-300 disabled:hover:bg-transparent px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <LogIn className="w-4 h-4" /> Acessar
                  </button>
                  {(unit.modules.includes('agendamento') || unit.modules.includes('lista')) && (
                    <button
                      onClick={() => setLink({ unit, kind: 'cliente' })}
                      className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Link2 className="w-4 h-4" /> Link do cliente
                    </button>
                  )}
                  <button
                    onClick={() => setLink({ unit, kind: 'barbearia' })}
                    className="flex items-center gap-1.5 text-sm font-medium text-amber-600 hover:bg-amber-50 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <Store className="w-4 h-4" /> Link do estabelecimento
                  </button>
                  <button
                    onClick={() => setMode({ kind: 'edit', unit })}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Excluir "${unit.name}" e todos os seus dados? Esta ação não pode ser desfeita.`)) {
                        removeUnit(unit.id);
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </div>

      {link && <LinkModal unit={link.unit} kind={link.kind} onClose={() => setLink(null)} />}
    </div>
  );
}

function LinkModal({ unit, kind, onClose }: { unit: Unit; kind: 'cliente' | 'barbearia'; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const isClient = kind === 'cliente';
  const path = isClient ? 'agendamento' : 'empresa';
  const url = `${window.location.origin}${window.location.pathname}#/${path}/${slugify(unit.name)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silencioso
    }
  };

  const onlyList = unit.modules.includes('lista') && !unit.modules.includes('agendamento');
  const clientDesc = onlyList
    ? 'entrar na lista de espera.'
    : unit.modules.includes('lista')
      ? 'agendar horário e entrar na lista de espera.'
      : 'agendar horário.';

  const title = isClient ? 'Link do cliente' : 'Link do estabelecimento';
  const Icon = isClient ? Link2 : Store;
  const accent = isClient ? 'text-emerald-600' : 'text-amber-600';
  const btn = isClient ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Icon className={`w-5 h-5 ${accent}`} /> {title}
          </h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-slate-500 mb-4">
            {isClient ? (
              <>Compartilhe com os clientes de <strong className="text-slate-700">{unit.name}</strong>. A página permite {clientDesc}</>
            ) : (
              <>Link de acesso ao <strong className="text-slate-700">sistema operacional</strong> de {unit.name} (área da equipe: agenda, lista de espera, dashboard e gestão). Use nos dispositivos do estabelecimento.</>
            )}
          </p>

          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 mb-4">
            <input readOnly value={url} className="flex-1 bg-transparent text-sm text-slate-700 focus:outline-none truncate" onFocus={(e) => e.target.select()} />
          </div>

          <div className="flex gap-3">
            <button onClick={copy} className={`flex-1 flex items-center justify-center gap-2 ${btn} text-white px-4 py-2.5 rounded-lg font-medium text-sm transition-colors`}>
              {copied ? <><Check className="w-4 h-4" /> Copiado!</> : <><Copy className="w-4 h-4" /> Copiar link</>}
            </button>
            <a href={url} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-lg font-medium text-sm transition-colors">
              <ExternalLink className="w-4 h-4" /> Abrir página
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
