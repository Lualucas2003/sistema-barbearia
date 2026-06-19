import React, { createContext, useContext, ReactNode } from 'react';
import { Barber, Service, Appointment, DayConfig, ShopConfig, UnitData, QueueEntry, PixPayment, StockItem } from '../types';
import { storageKey, usePersistedState, makeId } from '../data/store';

interface BarberContextType {
  barbers: Barber[];
  services: Service[];
  appointments: Appointment[];
  queue: QueueEntry[];
  pix: PixPayment[];
  dayConfigs: DayConfig[];
  shopConfig: ShopConfig;
  addQueueEntry: (entry: Omit<QueueEntry, 'id' | 'status' | 'code'>) => QueueEntry;
  updateQueueStatus: (id: string, status: QueueEntry['status']) => void;
  removeQueueEntry: (id: string) => void;
  addPixPayment: (p: Omit<PixPayment, 'id' | 'createdAt'>) => void;
  removePixPayment: (id: string) => void;
  stock: StockItem[];
  addStockItem: (item: Omit<StockItem, 'id' | 'createdAt'>) => void;
  updateStockItem: (id: string, patch: Partial<Omit<StockItem, 'id' | 'createdAt'>>) => void;
  removeStockItem: (id: string) => void;
  addService: (service: Omit<Service, 'id'>) => void;
  updateService: (id: string, service: Omit<Service, 'id'>) => void;
  removeService: (id: string) => void;
  addAppointment: (appointment: Omit<Appointment, 'id' | 'status'>) => void;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  updateDayConfig: (config: DayConfig) => void;
  updateShopConfig: (config: ShopConfig) => void;
  addBarber: (barber: Omit<Barber, 'id'>) => void;
  removeBarber: (id: string) => void;
}

const defaultBarbers: Barber[] = [
  { id: '1', name: 'Diego "Navalha"', photoUrl: 'https://i.pravatar.cc/150?u=diego' },
  { id: '2', name: 'Carlos Fade', photoUrl: 'https://i.pravatar.cc/150?u=carlos' },
  { id: '3', name: 'Marcos Silva', photoUrl: 'https://i.pravatar.cc/150?u=marcos' },
];

const defaultServices: Service[] = [
  { id: '1', name: 'Corte na Tesoura', price: 40, durationMinutes: 30 },
  { id: '2', name: 'Corte Degradê (Fade)', price: 45, durationMinutes: 45 },
  { id: '3', name: 'Barba Terapia', price: 35, durationMinutes: 30 },
  { id: '4', name: 'Corte + Barba', price: 70, durationMinutes: 60 },
  { id: '5', name: 'Luzes / Platinado', price: 120, durationMinutes: 90 },
];

// Dados iniciais de uma unidade recém-criada.
function seedUnitData(): UnitData {
  const today = new Date().toISOString().split('T')[0];
  return {
    barbers: defaultBarbers,
    services: defaultServices,
    appointments: [
      { id: 'a1', barberId: '1', serviceIds: ['1'], clientName: 'João Pedro', date: today, time: '09:00', price: 40, status: 'scheduled' },
      { id: 'a2', barberId: '2', serviceIds: ['4'], clientName: 'Lucas Moura', date: today, time: '10:00', price: 70, status: 'scheduled' },
      { id: 'a3', barberId: '1', serviceIds: ['5'], clientName: 'Felipe Santos', date: today, time: '15:00', price: 120, status: 'scheduled' },
    ],
    queue: [],
    pix: [],
    stock: [
      { id: 's1', name: 'Lâmina descartável', category: 'Consumível', quantity: 50, minQuantity: 10, unitPrice: 1.5, usesPerClient: 1, durabilityValue: 1, durabilityUnit: 'dias', createdAt: new Date(0).toISOString() },
      { id: 's2', name: 'Máquina de corte', category: 'Equipamento', quantity: 3, minQuantity: 1, unitPrice: 350, durabilityValue: 24, durabilityUnit: 'meses', maintenanceIntervalDays: 90, lastMaintenance: today, createdAt: new Date(0).toISOString() },
    ],
    dayConfigs: [],
    shopConfig: { closedDaysOfWeek: [0] }, // Domingo fechado por padrão
  };
}

/** Código curto sem caracteres ambíguos (sem 0/O, 1/I). */
function makeQueueCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

const BarberContext = createContext<BarberContextType | undefined>(undefined);

/**
 * Provê os dados operacionais de UMA unidade. Os dados são isolados por
 * `unitId` na camada de persistência. Monte com `key={unitId}` para garantir
 * releitura limpa ao trocar de unidade.
 */
export function BarberProvider({ unitId, children }: { unitId: string; children: ReactNode }) {
  const [data, setData] = usePersistedState<UnitData>(
    storageKey.unitData(unitId),
    seedUnitData,
  );

  const { barbers, services, appointments, dayConfigs, shopConfig } = data;
  const queue = data.queue ?? []; // fallback p/ unidades salvas antes deste módulo
  const pix = data.pix ?? [];
  const stock = data.stock ?? [];

  const addQueueEntry = (entry: Omit<QueueEntry, 'id' | 'status' | 'code'>) => {
    const newEntry: QueueEntry = { ...entry, id: makeId(), code: makeQueueCode(), status: 'waiting' };
    setData((d) => ({ ...d, queue: [...(d.queue ?? []), newEntry] }));
    return newEntry;
  };

  const updateQueueStatus = (id: string, status: QueueEntry['status']) => {
    setData((d) => ({
      ...d,
      queue: (d.queue ?? []).map((q) => (q.id === id ? { ...q, status } : q)),
    }));
  };

  const removeQueueEntry = (id: string) => {
    setData((d) => ({ ...d, queue: (d.queue ?? []).filter((q) => q.id !== id) }));
  };

  const addPixPayment = (p: Omit<PixPayment, 'id' | 'createdAt'>) => {
    const entry: PixPayment = { ...p, id: makeId(), createdAt: new Date().toISOString() };
    setData((d) => ({ ...d, pix: [...(d.pix ?? []), entry] }));
  };

  const removePixPayment = (id: string) => {
    setData((d) => ({ ...d, pix: (d.pix ?? []).filter((p) => p.id !== id) }));
  };

  const addStockItem = (item: Omit<StockItem, 'id' | 'createdAt'>) => {
    const entry: StockItem = { ...item, id: makeId(), createdAt: new Date().toISOString() };
    setData((d) => ({ ...d, stock: [...(d.stock ?? []), entry] }));
  };

  const updateStockItem = (id: string, patch: Partial<Omit<StockItem, 'id' | 'createdAt'>>) => {
    setData((d) => ({ ...d, stock: (d.stock ?? []).map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  };

  const removeStockItem = (id: string) => {
    setData((d) => ({ ...d, stock: (d.stock ?? []).filter((s) => s.id !== id) }));
  };

  const addService = (service: Omit<Service, 'id'>) => {
    setData((d) => ({ ...d, services: [...d.services, { ...service, id: makeId() }] }));
  };

  const removeService = (id: string) => {
    setData((d) => ({ ...d, services: d.services.filter((s) => s.id !== id) }));
  };

  const updateService = (id: string, updated: Omit<Service, 'id'>) => {
    setData((d) => ({
      ...d,
      services: d.services.map((s) => (s.id === id ? { ...s, ...updated } : s)),
    }));
  };

  const addAppointment = (appointment: Omit<Appointment, 'id' | 'status'>) => {
    const newAppointment: Appointment = { ...appointment, id: makeId(), status: 'scheduled' };
    setData((d) => ({ ...d, appointments: [...d.appointments, newAppointment] }));
  };

  const addBarber = (barber: Omit<Barber, 'id'>) => {
    const newBarber: Barber = { ...barber, id: makeId() };
    setData((d) => ({ ...d, barbers: [...d.barbers, newBarber] }));
  };

  const removeBarber = (id: string) => {
    setData((d) => ({ ...d, barbers: d.barbers.filter((b) => b.id !== id) }));
  };

  const updateAppointmentStatus = (id: string, status: Appointment['status']) => {
    setData((d) => ({
      ...d,
      appointments: d.appointments.map((app) => (app.id === id ? { ...app, status } : app)),
    }));
  };

  const updateDayConfig = (config: DayConfig) => {
    setData((d) => {
      const exists = d.dayConfigs.some((c) => c.date === config.date);
      return {
        ...d,
        dayConfigs: exists
          ? d.dayConfigs.map((c) => (c.date === config.date ? config : c))
          : [...d.dayConfigs, config],
      };
    });
  };

  const updateShopConfig = (config: ShopConfig) => {
    setData((d) => ({ ...d, shopConfig: config }));
  };

  return (
    <BarberContext.Provider
      value={{
        barbers,
        services,
        appointments,
        queue,
        pix,
        dayConfigs,
        shopConfig,
        addQueueEntry,
        updateQueueStatus,
        removeQueueEntry,
        addPixPayment,
        removePixPayment,
        stock,
        addStockItem,
        updateStockItem,
        removeStockItem,
        addService,
        updateService,
        removeService,
        addAppointment,
        updateAppointmentStatus,
        updateDayConfig,
        updateShopConfig,
        addBarber,
        removeBarber,
      }}
    >
      {children}
    </BarberContext.Provider>
  );
}

export function useBarberState() {
  const context = useContext(BarberContext);
  if (context === undefined) {
    throw new Error('useBarberState must be used within a BarberProvider');
  }
  return context;
}
