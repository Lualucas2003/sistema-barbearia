import { createContext, useContext } from 'react';
import type { ModuleKey } from '../types';

/**
 * Quem está usando o sistema da unidade e o que pode fazer.
 * - isOwner = true: dono/gerente (ou acesso via Administração Geral) → acesso total.
 * - isOwner = false: barbeiro → capacidades vêm do perfil (UnitRole).
 *
 * O valor padrão é "dono" (acesso total) para o acesso via painel pai.
 */
export interface UnitAuth {
  isOwner: boolean;
  barberId: string | null;
  /** Módulos que pode acessar ('all' = todos os da unidade). */
  allowedModules: ModuleKey[] | 'all';
  /** Vê dados de todos os profissionais (senão, só os próprios). */
  viewAll: boolean;
  /** Pode criar/editar serviços. */
  editServices: boolean;
  /** Pode gerenciar a equipe. */
  manageTeam: boolean;
}

export const OWNER_AUTH: UnitAuth = {
  isOwner: true,
  barberId: null,
  allowedModules: 'all',
  viewAll: true,
  editServices: true,
  manageTeam: true,
};

const UnitAuthContext = createContext<UnitAuth>(OWNER_AUTH);

export const UnitAuthProvider = UnitAuthContext.Provider;
export const useUnitAuth = () => useContext(UnitAuthContext);
