import type { Billing, Discount } from '../types';

/** Valores padrão da plataforma. */
export const MONTHLY_FEE = 350;
export const SETUP_FEE = 700;

export function defaultBilling(): Billing {
  return { monthlyFee: MONTHLY_FEE, setupFee: SETUP_FEE };
}

export const brl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Valor do desconto em reais, a partir da mensalidade cheia. */
export function discountAmount(monthlyFee: number, discount?: Discount): number {
  if (!discount || discount.value <= 0) return 0;
  const off = discount.kind === 'percent' ? monthlyFee * (discount.value / 100) : discount.value;
  return Math.min(monthlyFee, Math.max(0, off));
}

/** Mensalidade bruta = base + automações contratadas. */
export function grossMonthly(billing: Billing, automationsTotal = 0): number {
  return billing.monthlyFee + automationsTotal;
}

/** Mensalidade já com o desconto aplicado (desconto incide sobre base + automações). */
export function effectiveMonthly(billing: Billing, automationsTotal = 0): number {
  const gross = grossMonthly(billing, automationsTotal);
  return Math.max(0, gross - discountAmount(gross, billing.discount));
}

/** Total a pagar no primeiro mês = implementação (única vez) + mensalidade com desconto. */
export function firstMonthTotal(billing: Billing, automationsTotal = 0): number {
  return billing.setupFee + effectiveMonthly(billing, automationsTotal);
}

/** Texto curto descrevendo a vigência do desconto. */
export function discountScopeLabel(discount?: Discount): string {
  if (!discount || discount.value <= 0) return '';
  if (discount.scope === 'forever') return 'Para sempre';
  const m = discount.months ?? 0;
  return `Por ${m} ${m === 1 ? 'mês' : 'meses'}`;
}
