import { loadState, storageKey } from './store';
import type { Unit, UnitData, Appointment, PixPayment } from '../types';

/**
 * Acesso CENTRALIZADO aos dados de todas as unidades, usado pelo painel pai.
 * Lê o store de cada unidade e agrega tudo num só lugar.
 *
 * Quando o banco existir, basta reapontar `readUnitData` para sua API que
 * todos os agregados abaixo continuam funcionando.
 */

const EMPTY_UNIT_DATA: UnitData = {
  barbers: [],
  services: [],
  appointments: [],
  queue: [],
  pix: [],
  stock: [],
  roles: [],
  dayConfigs: [],
  shopConfig: { closedDaysOfWeek: [] },
};

export function readUnitData(unitId: string): UnitData {
  return loadState<UnitData>(storageKey.unitData(unitId), EMPTY_UNIT_DATA);
}

export interface UnitStats {
  unit: Unit;
  data: UnitData;
  appointments: number;
  scheduled: number;
  revenue: number;
  barbers: number;
  services: number;
}

export interface NetworkStats {
  totalUnits: number;
  totalAppointments: number;
  totalScheduled: number;
  totalRevenue: number;
  totalBarbers: number;
  totalServices: number;
  activeModules: number;
  perUnit: UnitStats[];
  /** Agendamentos mais recentes de TODA a rede, já com o nome da unidade. */
  recent: Array<Appointment & { unitId: string; unitName: string; serviceNames: string }>;
}

/* ----------------------------------------------------------------------------
 * Análises com filtro de período e unidade (usado no Painel do admin pai).
 * -------------------------------------------------------------------------- */

export type Period = 'semanal' | 'mensal' | 'bimensal' | 'trimestral' | 'anual' | 'bianual';

export const PERIODS: { key: Period; label: string; days: number }[] = [
  { key: 'semanal', label: 'Semanal', days: 7 },
  { key: 'mensal', label: 'Mensal', days: 30 },
  { key: 'bimensal', label: 'Bimensal (2 meses)', days: 60 },
  { key: 'trimestral', label: 'Trimestral', days: 90 },
  { key: 'anual', label: 'Anual', days: 365 },
  { key: 'bianual', label: 'Bianual (2 anos)', days: 730 },
];

export interface BarDatum {
  label: string;
  value: number;
}

export interface Analytics {
  scopeLabel: string;
  periodLabel: string;
  /** Serviços feitos por unidade (respeitando o período). */
  servicesByUnit: BarDatum[];
  /** Serviços feitos por tipo (no escopo selecionado). */
  servicesByType: BarDatum[];
  /** Receita por unidade. */
  revenueByUnit: BarDatum[];
  uniqueClients: number;
  totalServices: number;
  totalAppointments: number;
  revenue: number;
  avgTicket: number;
  avgServicesPerAppointment: number;
  cancelRate: number;
  topService: BarDatum | null;
  topBarber: BarDatum | null;
}

export function periodStartStr(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

export function getAnalytics(units: Unit[], unitId: string | null, period: Period): Analytics {
  const periodDef = PERIODS.find((p) => p.key === period) ?? PERIODS[1];
  const startStr = periodStartStr(periodDef.days);
  const scope = unitId ? units.filter((u) => u.id === unitId) : units;

  const servicesByUnit: BarDatum[] = [];
  const revenueByUnit: BarDatum[] = [];
  const byType = new Map<string, number>();
  const byBarber = new Map<string, number>();
  const clients = new Set<string>();

  let totalServices = 0;
  let totalActiveAppts = 0; // não cancelados
  let totalAllAppts = 0; // inclui cancelados (para taxa)
  let cancelled = 0;
  let revenue = 0;

  for (const unit of scope) {
    const data = readUnitData(unit.id);
    const inPeriod = data.appointments.filter((a) => a.date >= startStr);

    let unitServices = 0;
    let unitRevenue = 0;

    for (const a of inPeriod) {
      totalAllAppts += 1;
      if (a.status === 'cancelled') {
        cancelled += 1;
        continue;
      }
      totalActiveAppts += 1;
      clients.add(a.clientName.trim().toLowerCase());
      revenue += a.price;
      unitRevenue += a.price;

      const barberName = data.barbers.find((b) => b.id === a.barberId)?.name ?? '—';
      a.serviceIds.forEach((id) => {
        const name = data.services.find((s) => s.id === id)?.name ?? 'Outro';
        byType.set(name, (byType.get(name) ?? 0) + 1);
        byBarber.set(barberName, (byBarber.get(barberName) ?? 0) + 1);
        unitServices += 1;
        totalServices += 1;
      });
    }

    servicesByUnit.push({ label: unit.name, value: unitServices });
    revenueByUnit.push({ label: unit.name, value: unitRevenue });
  }

  const sortDesc = (a: BarDatum, b: BarDatum) => b.value - a.value;
  const servicesByType = [...byType.entries()].map(([label, value]) => ({ label, value })).sort(sortDesc);
  const barbers = [...byBarber.entries()].map(([label, value]) => ({ label, value })).sort(sortDesc);

  return {
    scopeLabel: unitId ? scope[0]?.name ?? 'Unidade' : 'Todas as unidades',
    periodLabel: periodDef.label,
    servicesByUnit: servicesByUnit.sort(sortDesc),
    servicesByType,
    revenueByUnit: revenueByUnit.sort(sortDesc),
    uniqueClients: clients.size,
    totalServices,
    totalAppointments: totalActiveAppts,
    revenue,
    avgTicket: totalActiveAppts > 0 ? revenue / totalActiveAppts : 0,
    avgServicesPerAppointment: totalActiveAppts > 0 ? totalServices / totalActiveAppts : 0,
    cancelRate: totalAllAppts > 0 ? (cancelled / totalAllAppts) * 100 : 0,
    topService: servicesByType[0] ?? null,
    topBarber: barbers[0] ?? null,
  };
}

/* ----------------------------------------------------------------------------
 * Catálogo de serviços agregado de TODAS as unidades (padrão da rede).
 * -------------------------------------------------------------------------- */

export interface ServiceCatalogItem {
  name: string;
  unitsCount: number;
  avgPrice: number;
  minPrice: number;
  maxPrice: number;
  avgDuration: number;
  units: string[];
}

export function getServiceCatalog(units: Unit[]): ServiceCatalogItem[] {
  const groups = new Map<string, { name: string; prices: number[]; durations: number[]; units: Set<string> }>();

  for (const unit of units) {
    const data = readUnitData(unit.id);
    for (const s of data.services) {
      const key = s.name.trim().toLowerCase();
      if (!key) continue;
      let g = groups.get(key);
      if (!g) {
        g = { name: s.name.trim(), prices: [], durations: [], units: new Set() };
        groups.set(key, g);
      }
      g.prices.push(s.price);
      g.durations.push(s.durationMinutes);
      g.units.add(unit.name);
    }
  }

  const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

  return [...groups.values()]
    .map((g) => ({
      name: g.name,
      unitsCount: g.units.size,
      avgPrice: Math.round(avg(g.prices) * 100) / 100,
      minPrice: Math.min(...g.prices),
      maxPrice: Math.max(...g.prices),
      avgDuration: Math.max(5, Math.round(avg(g.durations) / 5) * 5),
      units: [...g.units],
    }))
    .sort((a, b) => b.unitsCount - a.unitsCount || a.name.localeCompare(b.name));
}

/* ----------------------------------------------------------------------------
 * Histórico de pagamentos de mensalidade feitos pelas unidades (painel pai).
 * -------------------------------------------------------------------------- */

export interface UnitPayment extends PixPayment {
  unitId: string;
  unitName: string;
}

export function getPaymentsHistory(units: Unit[]): UnitPayment[] {
  return units
    .flatMap((u) =>
      readUnitData(u.id).pix.map((p) => ({ ...p, unitId: u.id, unitName: u.name })),
    )
    .sort((a, b) => (a.date + a.createdAt < b.date + b.createdAt ? 1 : -1));
}

export function getNetworkStats(units: Unit[]): NetworkStats {
  const perUnit: UnitStats[] = units.map((unit) => {
    const data = readUnitData(unit.id);
    const scheduled = data.appointments.filter((a) => a.status === 'scheduled');
    const revenue = scheduled.reduce((sum, a) => sum + a.price, 0);
    return {
      unit,
      data,
      appointments: data.appointments.length,
      scheduled: scheduled.length,
      revenue,
      barbers: data.barbers.length,
      services: data.services.length,
    };
  });

  const recent = perUnit
    .flatMap(({ unit, data }) =>
      data.appointments.map((a) => ({
        ...a,
        unitId: unit.id,
        unitName: unit.name,
        serviceNames: a.serviceIds
          .map((id) => data.services.find((s) => s.id === id)?.name)
          .filter(Boolean)
          .join(', '),
      })),
    )
    .sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1))
    .slice(0, 8);

  return {
    totalUnits: units.length,
    totalAppointments: perUnit.reduce((s, u) => s + u.appointments, 0),
    totalScheduled: perUnit.reduce((s, u) => s + u.scheduled, 0),
    totalRevenue: perUnit.reduce((s, u) => s + u.revenue, 0),
    totalBarbers: perUnit.reduce((s, u) => s + u.barbers, 0),
    totalServices: perUnit.reduce((s, u) => s + u.services, 0),
    activeModules: units.reduce((s, u) => s + u.modules.length, 0),
    perUnit,
    recent,
  };
}
