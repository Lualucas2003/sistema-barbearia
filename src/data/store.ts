import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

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
  modulePrices: `${PREFIX}:platform:modulePrices`,
  conditions: `${PREFIX}:platform:conditions`,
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
  // Espelha no servidor (se houver). Falha silenciosa em modo offline/dev sem API.
  void pushToApi(key, value);
}

export function removeState(key: string): void {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(key);
  } catch (err) {
    console.warn(`[store] Falha ao remover "${key}":`, err);
  }
  void deleteFromApi(key);
}

/* ----------------------------------------------------------------------------
 * Sincronização com o backend (API /api/state). O localStorage funciona como
 * cache local; o servidor (PostgreSQL) é a fonte compartilhada entre dispositivos.
 * -------------------------------------------------------------------------- */
let apiAvailable = false;

async function pushToApi<T>(key: string, value: T): Promise<void> {
  if (!apiAvailable) return;
  try {
    await fetch(`/api/state/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(value),
    });
  } catch {
    /* ignora falha de rede */
  }
}

async function deleteFromApi(key: string): Promise<void> {
  if (!apiAvailable) return;
  try {
    await fetch(`/api/state/${encodeURIComponent(key)}`, { method: 'DELETE' });
  } catch {
    /* ignora */
  }
}

/** Envia uma chave já serializada (JSON cru do localStorage) para a API. */
async function putRaw(key: string, rawJson: string): Promise<void> {
  await fetch(`/api/state/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: rawJson,
  });
}

/** Sobe TODAS as chaves deste navegador (prefixo do app) para o servidor. */
export async function uploadLocalDataToServer(): Promise<number> {
  if (!isBrowser) return 0;
  let count = 0;
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (!k || !k.startsWith(`${PREFIX}:`)) continue;
    const raw = window.localStorage.getItem(k);
    if (raw == null) continue;
    try {
      await putRaw(k, raw);
      count++;
    } catch {
      /* ignora */
    }
  }
  return count;
}

/**
 * Carrega o estado do servidor para o localStorage ANTES de renderizar o app.
 * - Servidor com dados: hidrata o localStorage a partir dele.
 * - Servidor vazio: sobe os dados locais deste navegador (primeira sincronização).
 * - Sem API (dev sem servidor): segue usando só o localStorage.
 */
export async function hydrateFromApi(): Promise<void> {
  if (!isBrowser) return;
  try {
    const res = await fetch('/api/state', { headers: { Accept: 'application/json' } });
    if (!res.ok) return;
    const data = (await res.json()) as Record<string, unknown>;
    apiAvailable = true;
    const keys = Object.keys(data);
    if (keys.length === 0) {
      // Servidor vazio: envia os dados locais existentes para o banco.
      await uploadLocalDataToServer();
      return;
    }
    for (const [k, v] of Object.entries(data)) {
      try {
        window.localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* quota */
      }
    }
  } catch {
    apiAvailable = false;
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

  // Persiste a cada mudança (e também o valor inicial, para semear o servidor).
  useEffect(() => {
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
