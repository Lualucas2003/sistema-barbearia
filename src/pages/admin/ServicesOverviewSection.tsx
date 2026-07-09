import React, { useMemo } from 'react';
import { Tag, Building2, AlertTriangle } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { getServiceCatalog } from '../../data/central';
import { brl } from '../../data/billing';

/** Visão central de todos os serviços cadastrados pelas unidades (filhos). */
export function ServicesOverviewSection() {
  const { units } = usePlatform();
  const catalog = useMemo(() => getServiceCatalog(units), [units]);

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500 -mt-2">
        Serviços cadastrados pelas unidades. Serviços com o <strong>mesmo nome</strong> são agrupados — útil para
        acompanhar o padrão de nomes, preços e duração entre as unidades.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Kpi label="Serviços distintos" value={catalog.length} />
        <Kpi label="Em todas as unidades" value={catalog.filter((c) => c.unitsCount === units.length && units.length > 0).length} />
        <Kpi label="Com preço divergente" value={catalog.filter((c) => c.minPrice !== c.maxPrice).length} />
        <Kpi label="Só em 1 unidade" value={catalog.filter((c) => c.unitsCount === 1).length} />
      </div>

      <div className="@container bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="hidden @4xl:grid grid-cols-[2fr_1fr_1.4fr_1fr_1.6fr] gap-4 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <span>Serviço</span>
          <span>Unidades</span>
          <span>Preço (médio)</span>
          <span>Duração média</span>
          <span>Presente em</span>
        </div>

        {catalog.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Tag className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            Nenhum serviço cadastrado pelas unidades ainda.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {catalog.map((c) => {
              const varies = c.minPrice !== c.maxPrice;
              return (
                <div key={c.name} className="grid @4xl:grid-cols-[2fr_1fr_1.4fr_1fr_1.6fr] gap-2 @4xl:gap-4 px-5 py-4 @4xl:items-center hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                      <Tag className="w-4 h-4" />
                    </div>
                    <span className="font-semibold text-slate-900 truncate">{c.name}</span>
                  </div>

                  <div className="text-sm text-slate-600">{c.unitsCount} {c.unitsCount === 1 ? 'unidade' : 'unidades'}</div>

                  <div className="text-sm">
                    <span className="font-semibold text-slate-900">{brl(c.avgPrice)}</span>
                    {varies && (
                      <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-amber-600" title="Preço varia entre unidades">
                        <AlertTriangle className="w-3 h-3" /> {brl(c.minPrice)}–{brl(c.maxPrice)}
                      </span>
                    )}
                  </div>

                  <div className="text-sm text-slate-600">{c.avgDuration} min</div>

                  <div className="flex flex-wrap gap-1.5">
                    {c.units.map((u) => (
                      <span key={u} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        <Building2 className="w-3 h-3" /> {u}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
      <div className="text-2xl font-display font-bold text-slate-900">{value}</div>
      <div className="text-xs text-slate-500 mt-1">{label}</div>
    </div>
  );
}
