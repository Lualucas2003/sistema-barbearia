import React, { useMemo, useState } from 'react';
import { useBarberState } from '../context/BarberContext';
import { usePlatform } from '../context/PlatformContext';
import { useUnitAuth } from '../context/UnitAuthContext';
import { getServiceCatalog } from '../data/central';
import { Plus, Trash2, Edit2, X, Check, Sparkles, Lock } from 'lucide-react';

const brl = (n: number) => `R$ ${n.toFixed(2)}`;

export function ServicesPage() {
  const { services, addService, removeService, updateService } = useBarberState();
  const { units } = usePlatform();
  const { editServices } = useUnitAuth();

  // Sugestões: serviços que OUTRAS unidades já cadastraram e esta ainda não tem.
  const existing = new Set(services.map((s) => s.name.trim().toLowerCase()));
  const suggestions = useMemo(
    () => getServiceCatalog(units).filter((c) => !existing.has(c.name.trim().toLowerCase())),
    [units, services],
  );

  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('30');

  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editServiceName, setEditServiceName] = useState('');
  const [editServicePrice, setEditServicePrice] = useState('');
  const [editServiceDuration, setEditServiceDuration] = useState('');

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (newServiceName && newServicePrice && newServiceDuration) {
      addService({
        name: newServiceName,
        price: parseFloat(newServicePrice),
        durationMinutes: parseInt(newServiceDuration, 10),
      });
      setNewServiceName('');
      setNewServicePrice('');
      setNewServiceDuration('30');
    }
  };

  const startEditService = (service: typeof services[number]) => {
    setEditingServiceId(service.id);
    setEditServiceName(service.name);
    setEditServicePrice(service.price.toString());
    setEditServiceDuration(service.durationMinutes.toString());
  };

  const saveEditService = () => {
    if (editingServiceId && editServiceName && editServicePrice && editServiceDuration) {
      updateService(editingServiceId, {
        name: editServiceName,
        price: parseFloat(editServicePrice),
        durationMinutes: parseInt(editServiceDuration, 10),
      });
      setEditingServiceId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-20">
      <header className="mb-6 md:mb-10">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 uppercase tracking-tight">Serviços</h1>
        <p className="text-sm md:text-base text-slate-500 mt-1 md:mt-2">Cadastre cortes, preços e duração.</p>
      </header>

      {!editServices && (
        <div className="bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 mb-6 text-sm text-slate-500 flex items-center gap-2">
          <Lock className="w-4 h-4" /> Somente leitura — apenas o dono pode editar os serviços.
        </div>
      )}

      {editServices && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm">
        <form onSubmit={handleAddService} className="flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Nome do corte/serviço"
              value={newServiceName}
              onChange={(e) => setNewServiceName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 mt-1 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
              required
            />
          </div>
          <div className="w-full sm:w-32">
            <input
              type="number"
              placeholder="Preço (R$)"
              value={newServicePrice}
              onChange={(e) => setNewServicePrice(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 mt-1 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
              required
              min="0"
              step="0.01"
            />
          </div>
          <div className="w-full sm:w-24">
            <input
              type="number"
              placeholder="Min"
              value={newServiceDuration}
              onChange={(e) => setNewServiceDuration(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 mt-1 text-slate-900 text-sm focus:outline-none focus:border-blue-600 transition-colors"
              required
              min="0"
              step="5"
            />
          </div>
          <button
            type="submit"
            className="mt-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 sm:py-0 rounded-lg flex items-center justify-center gap-2 transition-colors"
            title="Adicionar Serviço"
          >
            <Plus className="w-5 h-5" /> <span className="sm:hidden">Adicionar serviço</span>
          </button>
        </form>
      </div>
      )}

      {editServices && suggestions.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <h3 className="font-semibold text-slate-900">Já cadastrados em outras unidades</h3>
          </div>
          <p className="text-sm text-slate-500 mb-4">Adicione com 1 clique para manter o padrão da rede (preço e duração médios).</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => addService({ name: c.name, price: c.avgPrice, durationMinutes: c.avgDuration })}
                className="group flex items-center gap-2 bg-white border border-amber-200 hover:border-amber-400 rounded-lg pl-3 pr-2 py-1.5 text-sm transition-colors"
                title={`Padrão em ${c.unitsCount} ${c.unitsCount === 1 ? 'unidade' : 'unidades'}`}
              >
                <span className="font-medium text-slate-800">{c.name}</span>
                <span className="text-xs text-slate-500">{brl(c.avgPrice)} · {c.avgDuration}min</span>
                <span className="w-5 h-5 rounded-full bg-amber-100 group-hover:bg-amber-500 group-hover:text-white text-amber-700 flex items-center justify-center transition-colors">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {services.map((service) => (
          <div key={service.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors gap-3 shadow-sm">
            {editingServiceId === service.id ? (
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={editServiceName}
                  onChange={(e) => setEditServiceName(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600 min-w-0"
                />
                <input
                  type="number"
                  value={editServicePrice}
                  onChange={(e) => setEditServicePrice(e.target.value)}
                  className="w-20 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600"
                  step="0.01"
                  min="0"
                  title="Preço"
                />
                <input
                  type="number"
                  value={editServiceDuration}
                  onChange={(e) => setEditServiceDuration(e.target.value)}
                  className="w-16 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-slate-900 text-sm focus:outline-none focus:border-blue-600"
                  min="0"
                  step="5"
                  title="Minutos"
                />
              </div>
            ) : (
              <div>
                <h3 className="font-medium text-slate-900">{service.name}</h3>
                <p className="text-sm font-bold text-blue-600 flex items-center gap-2">
                  R$ {service.price.toFixed(2)}
                  <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{service.durationMinutes} min</span>
                </p>
              </div>
            )}

            <div className={`flex items-center gap-1 ${editServices ? '' : 'hidden'}`}>
              {editingServiceId === service.id ? (
                <>
                  <button onClick={saveEditService} className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditingServiceId(null)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => startEditService(service)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => removeService(service.id)}
                    className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                    title="Remover Serviço"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
