export interface PricedLine {
  quantidade: number;
  valor_unitario: number;
}

export function lineTotal(l: PricedLine): number {
  return Math.round(l.quantidade * l.valor_unitario * 100) / 100;
}

export function subtotal(lines: PricedLine[]): number {
  return Math.round(lines.reduce((acc, l) => acc + lineTotal(l), 0) * 100) / 100;
}

export function total(lines: PricedLine[], desconto = 0): number {
  return Math.max(0, Math.round((subtotal(lines) - desconto) * 100) / 100);
}

/** Travel fee: charged on every on-site service, never at the workshop. */
export function travelFee(isExternal: boolean, padrao: number): number {
  return isExternal ? padrao : 0;
}

export function clampTravelFee(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
