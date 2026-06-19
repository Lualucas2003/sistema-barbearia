import { createContext, useContext } from 'react';

/**
 * Quem está usando o sistema da unidade.
 * - isOwner = true: dono/gerente (ou acesso via Administração Geral) → acesso total.
 * - isOwner = false: barbeiro → vê apenas os próprios dados; Serviços/Equipe só leitura.
 *
 * O valor padrão é "dono" para que o acesso pelo painel pai (Acessar) tenha
 * acesso total sem precisar envolver um provider.
 */
export interface UnitAuth {
  isOwner: boolean;
  barberId: string | null;
}

const UnitAuthContext = createContext<UnitAuth>({ isOwner: true, barberId: null });

export const UnitAuthProvider = UnitAuthContext.Provider;
export const useUnitAuth = () => useContext(UnitAuthContext);
