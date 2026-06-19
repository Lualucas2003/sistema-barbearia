/**
 * Catálogo de temas de cores das unidades.
 * `primary` substitui a cor de marca azul; `accent` substitui a vermelha.
 * Aplicamos via variáveis CSS (override de --color-brand-*), então tudo que usa
 * as classes `brand-blue` / `brand-red` assume a cor do tema automaticamente.
 */
import type { CSSProperties } from 'react';

export interface Theme {
  id: string;
  name: string;
  primary: string;
  accent: string;
}

export const THEMES: Theme[] = [
  { id: 'classico', name: 'Azul Clássico', primary: '#2563eb', accent: '#dc2626' },
  { id: 'rubro', name: 'Rubro', primary: '#dc2626', accent: '#7f1d1d' },
  { id: 'esmeralda', name: 'Esmeralda', primary: '#059669', accent: '#047857' },
  { id: 'petroleo', name: 'Petróleo', primary: '#0891b2', accent: '#0e7490' },
  { id: 'indigo', name: 'Índigo', primary: '#4f46e5', accent: '#4338ca' },
  { id: 'violeta', name: 'Violeta', primary: '#7c3aed', accent: '#6d28d9' },
  { id: 'rosa', name: 'Rosa', primary: '#db2777', accent: '#be185d' },
  { id: 'ambar', name: 'Âmbar', primary: '#d97706', accent: '#b45309' },
  { id: 'laranja', name: 'Laranja', primary: '#ea580c', accent: '#c2410c' },
  { id: 'lima', name: 'Lima', primary: '#65a30d', accent: '#4d7c0f' },
  { id: 'teal', name: 'Verde-azulado', primary: '#0d9488', accent: '#0f766e' },
  { id: 'ardosia', name: 'Ardósia', primary: '#475569', accent: '#334155' },
  { id: 'grafite', name: 'Grafite', primary: '#1f2937', accent: '#111827' },
  { id: 'ceu', name: 'Céu', primary: '#0284c7', accent: '#0369a1' },
  { id: 'bordo', name: 'Bordô', primary: '#9f1239', accent: '#881337' },
  { id: 'dourado', name: 'Dourado', primary: '#ca8a04', accent: '#a16207' },
];

export const DEFAULT_THEME_ID = 'classico';

export const getTheme = (id?: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0];

/* --- Geração de tons a partir da cor principal --- */
type Rgb = [number, number, number];
const hexToRgb = (h: string): Rgb => {
  const x = h.replace('#', '');
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)];
};
const rgbToHex = ([r, g, b]: Rgb): string =>
  '#' + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('');
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const DARK_BASE: Rgb = [15, 23, 42]; // slate-900
const WHITE: Rgb = [255, 255, 255];

/**
 * Escala 50→900 derivada da cor principal (600 = cor base).
 * No modo escuro, os tons claros (50-300) escurecem (fundos suaves) e os
 * escuros (700-900) clareiam (texto de destaque legível no escuro).
 */
export function shadeScale(primary: string, dark = false): Record<number, string> {
  const p = hexToRgb(primary);
  if (dark) {
    return {
      50: rgbToHex(mix(p, DARK_BASE, 0.88)),
      100: rgbToHex(mix(p, DARK_BASE, 0.78)),
      200: rgbToHex(mix(p, DARK_BASE, 0.6)),
      300: rgbToHex(mix(p, DARK_BASE, 0.34)),
      400: rgbToHex(mix(p, WHITE, 0.08)),
      500: rgbToHex(mix(p, WHITE, 0.0)),
      600: primary,
      700: rgbToHex(mix(p, WHITE, 0.28)),
      800: rgbToHex(mix(p, WHITE, 0.48)),
      900: rgbToHex(mix(p, WHITE, 0.66)),
    };
  }
  return {
    50: rgbToHex(mix(p, WHITE, 0.92)),
    100: rgbToHex(mix(p, WHITE, 0.84)),
    200: rgbToHex(mix(p, WHITE, 0.7)),
    300: rgbToHex(mix(p, WHITE, 0.52)),
    400: rgbToHex(mix(p, WHITE, 0.3)),
    500: rgbToHex(mix(p, WHITE, 0.12)),
    600: primary,
    700: rgbToHex(mix(p, DARK_BASE, 0.18)),
    800: rgbToHex(mix(p, DARK_BASE, 0.34)),
    900: rgbToHex(mix(p, DARK_BASE, 0.5)),
  };
}

/** Tons distintos para gráficos (diferencia segmentos usando a mesma cor base). */
export function chartTones(primary: string, dark = false): string[] {
  const s = shadeScale(primary, dark);
  return [s[600], s[400], s[800], s[300], s[700], s[500], s[900], s[200]];
}

/** Override das cores de superfície (branco/slate) para o modo escuro. */
const DARK_SURFACE: Record<string, string> = {
  '--color-white': '#1e293b', // superfície de cards
  '--color-slate-50': '#0f172a', // fundo da página
  '--color-slate-100': '#1e293b',
  '--color-slate-200': '#334155', // bordas
  '--color-slate-300': '#475569',
  '--color-slate-400': '#64748b',
  '--color-slate-500': '#94a3b8',
  '--color-slate-600': '#cbd5e1',
  '--color-slate-700': '#e2e8f0',
  '--color-slate-800': '#f1f5f9',
  '--color-slate-900': '#f8fafc',
};

/**
 * Variáveis CSS do tema. Sobrescreve as cores de marca, a escala de azul e,
 * no modo escuro, as cores de superfície — tudo apenas dentro do wrapper.
 */
export function themeVars(theme: Theme, dark = false): CSSProperties {
  const s = shadeScale(theme.primary, dark);
  const vars: Record<string, string> = {
    '--color-brand-blue': theme.primary,
    '--color-brand-red': theme.accent,
    '--color-blue-50': s[50],
    '--color-blue-100': s[100],
    '--color-blue-200': s[200],
    '--color-blue-300': s[300],
    '--color-blue-400': s[400],
    '--color-blue-500': s[500],
    '--color-blue-600': s[600],
    '--color-blue-700': s[700],
    '--color-blue-800': s[800],
    '--color-blue-900': s[900],
  };
  if (dark) Object.assign(vars, DARK_SURFACE);
  return vars as CSSProperties;
}

export const rgba = (hex: string, alpha: number) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/** Estilo do wrapper: variáveis do tema + cor de fundo sólida (a imagem vai numa camada). */
export function buildSurfaceStyle(a: {
  themeId?: string;
  dark?: boolean;
  bgColor?: string;
}): CSSProperties {
  const style = themeVars(getTheme(a.themeId), a.dark) as Record<string, unknown>;
  if (a.bgColor) style.backgroundColor = a.bgColor;
  return style as CSSProperties;
}

/** Cor do overlay padrão conforme o modo. */
export const overlayColor = (dark?: boolean, bgColor?: string) => bgColor || (dark ? '#0f172a' : '#ffffff');
