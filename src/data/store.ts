import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

/**
 * Camada de persistência — ÚNICO ponto de troca para o futuro banco de dados.
 *
 * Hoje os dados são salvos no localStorage do navegador. Quando o banco
 * estiver pronto, basta reimplementar `loadState` / `saveState` / `removeState`
 * (por exemplo chamando sua API) que todo o resto do sistema continua igual.
 *
 * Convenção de chaves:
 *   barbearia:platform:units        -> lista de unidades (Unit[])
 *   barbearia:platform:currentUnit  -> id da unidade ativa
 *   barbearia:unit:<id>:data        -> dados operacionais daquela unidade
 */

const PREFIX = 'barbearia';

export const storageKey = {
  units: `${PREFIX}:platform:units`,
  currentUnit: `${PREFIX}:platform:currentUnit`,
  automations: `${PREFIX}:platform:automations`,
  users: `${PREFIX}:platform:users`,
  roles: `${PREFIX}:platform:roles`,
  session: `${PREFIX}:platform:session`,
  unitData: (unitId: string) => `${PREFIX}:unit:${unitId}:data`,
};

const isBrowser = typeof window !== 'undefined' && !!window.localStorage;

export function loadState<T>(key: string, fallback: T): T {
  if (!isBrowser) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[store] Falha ao ler "${key}":`, err);
    return fallback;
  }
}

export function saveState<T>(key: string, value: T): void {
  if (!isBrowser) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[store] Falha ao salvar "${key}":`, err);
  }
}

export function removeState(key: string): void {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[store] Falha ao remover "${key}":`, err);
  }
}

/**
 * Estado persistido reativo. Lê o valor inicial do store e grava a cada mudança.
 * O `key` é capturado na montagem — para trocar de unidade, remonte o provider
 * com `key={unitId}` para garantir releitura limpa.
 */
export function usePersistedState<T>(
  key: string,
  initial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial;
    return loadState<T>(key, fallback);
  });

  // Evita gravar no primeiro render (valor recém-lido do store).
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    saveState(key, state);
  }, [key, state]);

  return [state, setState];
}

/** Gera ids curtos sem dependências externas. */
export function makeId(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Converte um texto em slug amigável para URL (sem acentos/espaços). */
export function slugify(s: string): string {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'unidade'
  );
}
