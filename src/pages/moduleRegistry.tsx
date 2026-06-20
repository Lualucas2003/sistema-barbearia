import React from 'react';
import type { ModuleKey } from '../types';
import { ClientPage } from './ClientPage';
import { BarberPage } from './BarberPage';
import { ClientListPage } from './ClientListPage';
import { DashboardPage } from './DashboardPage';
import { PixHistoryPage } from './PixHistoryPage';
import { StockPage } from './StockPage';
import { UnitPermissionsPage } from './UnitPermissionsPage';
import { ServicesPage } from './ServicesPage';
import { TeamPage } from './TeamPage';
import { SchedulePage } from './SchedulePage';

/** Liga cada chave de módulo à página que a renderiza. */
export const MODULE_PAGES: Record<ModuleKey, React.ComponentType> = {
  agendamento: ClientPage,
  barbeiro: BarberPage,
  lista: ClientListPage,
  pix: PixHistoryPage,
  estoque: StockPage,
  dashboard: DashboardPage,
  servicos: ServicesPage,
  equipe: TeamPage,
  permissoes: UnitPermissionsPage,
  agenda: SchedulePage,
};
