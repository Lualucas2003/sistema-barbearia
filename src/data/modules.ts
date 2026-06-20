import {
  CalendarDays,
  Scissors,
  LayoutDashboard,
  Tag,
  Users,
  CalendarCog,
  ListChecks,
  QrCode,
  Boxes,
  ShieldHalf,
  type LucideIcon,
} from 'lucide-react';
import type { ModuleKey } from '../types';

export interface ModuleDef {
  key: ModuleKey;
  /** Rótulo completo (usado no Admin Geral). */
  label: string;
  /** Rótulo curto (usado na barra lateral). */
  short: string;
  description: string;
  icon: LucideIcon;
  group: 'Operação' | 'Gestão';
}

/**
 * Catálogo fixo de módulos. Para adicionar um módulo novo:
 *   1. inclua a chave em `ModuleKey` (types.ts)
 *   2. adicione um item aqui
 *   3. mapeie a página em src/pages/moduleRegistry.tsx
 */
export const MODULES: ModuleDef[] = [
  {
    key: 'agendamento',
    label: 'Agenda por Horário (Cliente)',
    short: 'Agendar',
    description: 'Forma 1: cliente escolhe profissional, data, HORÁRIO e serviços.',
    icon: CalendarDays,
    group: 'Operação',
  },
  {
    key: 'barbeiro',
    label: 'Área do Profissional',
    short: 'Profissional',
    description: 'Agenda do profissional em visão de dia/semana, com criação rápida de horários.',
    icon: Scissors,
    group: 'Operação',
  },
  {
    key: 'lista',
    label: 'Agenda em Lista (clientes por dia)',
    short: 'Lista',
    description: 'Forma 2: monta uma lista/fila de clientes por dia, sem horário fixo.',
    icon: ListChecks,
    group: 'Operação',
  },
  {
    key: 'pix',
    label: 'Mensalidade (PIX)',
    short: 'Mensalidade',
    description: 'Pagamento da mensalidade do sistema via PIX e histórico de pagamentos.',
    icon: QrCode,
    group: 'Gestão',
  },
  {
    key: 'dashboard',
    label: 'Dashboard / Financeiro',
    short: 'Dashboard',
    description: 'Métricas de receita, total de cortes, ticket médio e agendamentos recentes.',
    icon: LayoutDashboard,
    group: 'Gestão',
  },
  {
    key: 'estoque',
    label: 'Controle de Estoque',
    short: 'Estoque',
    description: 'Materiais e equipamentos: quantidade, preço, usos por cliente, durabilidade e manutenção.',
    icon: Boxes,
    group: 'Gestão',
  },
  {
    key: 'servicos',
    label: 'Serviços',
    short: 'Serviços',
    description: 'Cadastro de tipos de serviço, preços e duração.',
    icon: Tag,
    group: 'Gestão',
  },
  {
    key: 'equipe',
    label: 'Equipe',
    short: 'Equipe',
    description: 'Cadastro de profissionais e desempenho de cada um.',
    icon: Users,
    group: 'Gestão',
  },
  {
    key: 'permissoes',
    label: 'Perfis e Permissões',
    short: 'Permissões',
    description: 'Perfis de acesso dos profissionais: módulos visíveis e o que podem editar.',
    icon: ShieldHalf,
    group: 'Gestão',
  },
  {
    key: 'agenda',
    label: 'Configuração de Agenda',
    short: 'Agenda',
    description: 'Dias fixos fechados, feriados e recados especiais.',
    icon: CalendarCog,
    group: 'Gestão',
  },
];

export const MODULE_KEYS: ModuleKey[] = MODULES.map((m) => m.key);

export const getModule = (key: ModuleKey): ModuleDef | undefined =>
  MODULES.find((m) => m.key === key);

/** Mantém a lista de módulos de uma unidade na mesma ordem do catálogo. */
export const orderModules = (keys: ModuleKey[]): ModuleDef[] =>
  MODULES.filter((m) => keys.includes(m.key));
