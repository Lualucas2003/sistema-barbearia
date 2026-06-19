import { createContext, useContext } from 'react';
import type { Unit } from '../types';

/** Disponibiliza o objeto da unidade ativa para as páginas internas. */
const UnitContext = createContext<Unit | null>(null);

export const UnitContextProvider = UnitContext.Provider;
export const useCurrentUnit = () => useContext(UnitContext);
