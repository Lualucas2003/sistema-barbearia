import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import type { ModuleKey, Unit, GeoLocation, Billing, Automation } from '../types';
import { MODULE_KEYS } from '../data/modules';
import { defaultBilling } from '../data/billing';
import { DEFAULT_THEME_ID } from '../data/themes';
import {
  storageKey,
  usePersistedState,
  removeState,
  makeId,
} from '../data/store';

/** Campos aceitos ao criar uma unidade. */
export type NewUnitInput = {
  name: string;
  tagline?: string;
  logoUrl?: string;
  themeId?: string;
  themeDark?: boolean;
  bgColor?: string;
  bgImageUrl?: string;
  bgImageOpacity?: number;
  bgImageBlur?: number;
  clientThemeId?: string;
  clientThemeDark?: boolean;
  clientBgColor?: string;
  clientBgImageUrl?: string;
  clientBgImageOpacity?: number;
  clientBgImageBlur?: number;
  ownerEmail?: string;
  ownerPassword?: string;
  modules?: ModuleKey[];
  location?: GeoLocation;
  instagram?: string;
  automationIds?: string[];
  billing?: Billing;
};

interface PlatformContextType {
  units: Unit[];
  currentUnit: Unit | null;
  automations: Automation[];
  addAutomation: (data: Omit<Automation, 'id'>) => void;
  updateAutomation: (id: string, patch: Partial<Omit<Automation, 'id'>>) => void;
  removeAutomation: (id: string) => void;
  /** Soma mensal das automações contratadas por uma unidade. */
  automationsTotal: (unit: Unit) => number;
  /** A unidade contratou alguma automação de WhatsApp? */
  whatsappEnabled: (unit: Unit) => boolean;
  /** Cria uma unidade nova (subsistema). Por padrão já vem com todos os módulos. */
  addUnit: (data: NewUnitInput) => Unit;
  updateUnit: (id: string, patch: Partial<Omit<Unit, 'id' | 'createdAt'>>) => void;
  removeUnit: (id: string) => void;
  toggleModule: (unitId: string, moduleKey: ModuleKey) => void;
  enterUnit: (id: string) => void;
  exitUnit: () => void;
  /** A unidade ativa tem este módulo liberado? */
  hasModule: (moduleKey: ModuleKey) => boolean;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

/** Unidade de exemplo criada na primeira execução (substitui o mock antigo). */
function seedUnits(): Unit[] {
  return [
    {
      id: 'unidade-matriz',
      name: 'Barbearia do Shangai',
      tagline: 'Cortes Premium',
      modules: [...MODULE_KEYS],
      billing: defaultBilling(),
      createdAt: new Date(0).toISOString(),
    },
  ];
}

/** Automações de exemplo na primeira execução. */
function seedAutomations(): Automation[] {
  return [
    { id: 'aut-whatsapp', name: 'Lembrete por WhatsApp', description: 'Envia lembrete automático do horário ao cliente.', price: 49.9 },
    { id: 'aut-confirma', name: 'Confirmação automática', description: 'Confirma o agendamento e pede resposta do cliente.', price: 29.9 },
  ];
}

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [units, setUnits] = usePersistedState<Unit[]>(storageKey.units, seedUnits);
  const [currentUnitId, setCurrentUnitId] = usePersistedState<string | null>(
    storageKey.currentUnit,
    null,
  );
  const [automations, setAutomations] = usePersistedState<Automation[]>(
    storageKey.automations,
    seedAutomations,
  );

  const currentUnit = useMemo(
    () => units.find((u) => u.id === currentUnitId) ?? null,
    [units, currentUnitId],
  );

  const addUnit: PlatformContextType['addUnit'] = ({ name, tagline, logoUrl, themeId, themeDark, bgColor, bgImageUrl, bgImageOpacity, bgImageBlur, clientThemeId, clientThemeDark, clientBgColor, clientBgImageUrl, clientBgImageOpacity, clientBgImageBlur, ownerEmail, ownerPassword, modules, location, instagram, automationIds, billing }) => {
    const unit: Unit = {
      id: makeId(),
      name: name.trim(),
      tagline: tagline?.trim() || undefined,
      logoUrl,
      themeId: themeId ?? DEFAULT_THEME_ID,
      themeDark: themeDark ?? false,
      bgColor: bgColor || undefined,
      bgImageUrl: bgImageUrl || undefined,
      bgImageOpacity,
      bgImageBlur,
      clientThemeId,
      clientThemeDark,
      clientBgColor: clientBgColor || undefined,
      clientBgImageUrl: clientBgImageUrl || undefined,
      clientBgImageOpacity,
      clientBgImageBlur,
      ownerEmail: ownerEmail?.trim() || undefined,
      ownerPassword: ownerPassword || '123',
      modules: modules ?? [...MODULE_KEYS],
      automationIds: automationIds ?? [],
      location,
      instagram: instagram?.replace(/^@/, '').trim() || undefined,
      billing: billing ?? defaultBilling(),
      createdAt: new Date().toISOString(),
    };
    setUnits((prev) => [...prev, unit]);
    return unit;
  };

  const updateUnit: PlatformContextType['updateUnit'] = (id, patch) => {
    setUnits((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  };

  const removeUnit: PlatformContextType['removeUnit'] = (id) => {
    setUnits((prev) => prev.filter((u) => u.id !== id));
    removeState(storageKey.unitData(id));
    setCurrentUnitId((curr) => (curr === id ? null : curr));
  };

  const toggleModule: PlatformContextType['toggleModule'] = (unitId, moduleKey) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        const has = u.modules.includes(moduleKey);
        return {
          ...u,
          modules: has
            ? u.modules.filter((m) => m !== moduleKey)
            : [...u.modules, moduleKey],
        };
      }),
    );
  };

  const addAutomation: PlatformContextType['addAutomation'] = (data) => {
    setAutomations((prev) => [...prev, { ...data, id: makeId() }]);
  };

  const updateAutomation: PlatformContextType['updateAutomation'] = (id, patch) => {
    setAutomations((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeAutomation: PlatformContextType['removeAutomation'] = (id) => {
    setAutomations((prev) => prev.filter((a) => a.id !== id));
    // Remove a automação de qualquer unidade que a tivesse contratado.
    setUnits((prev) =>
      prev.map((u) =>
        u.automationIds?.includes(id) ? { ...u, automationIds: u.automationIds.filter((x) => x !== id) } : u,
      ),
    );
  };

  const automationsTotal: PlatformContextType['automationsTotal'] = (unit) =>
    (unit.automationIds ?? []).reduce((sum, id) => sum + (automations.find((a) => a.id === id)?.price ?? 0), 0);

  const whatsappEnabled: PlatformContextType['whatsappEnabled'] = (unit) =>
    (unit.automationIds ?? []).some((id) => {
      const a = automations.find((x) => x.id === id);
      return !!a && /whats|zap/i.test(a.name);
    });

  const enterUnit: PlatformContextType['enterUnit'] = (id) => setCurrentUnitId(id);
  const exitUnit: PlatformContextType['exitUnit'] = () => setCurrentUnitId(null);

  const hasModule: PlatformContextType['hasModule'] = (moduleKey) =>
    !!currentUnit?.modules.includes(moduleKey);

  return (
    <PlatformContext.Provider
      value={{
        units,
        currentUnit,
        automations,
        addAutomation,
        updateAutomation,
        removeAutomation,
        automationsTotal,
        whatsappEnabled,
        addUnit,
        updateUnit,
        removeUnit,
        toggleModule,
        enterUnit,
        exitUnit,
        hasModule,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (ctx === undefined) {
    throw new Error('usePlatform deve ser usado dentro de um PlatformProvider');
  }
  return ctx;
}
