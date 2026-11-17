const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Sob orçamento";
  return brl.format(Number(value));
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(iso));
}

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

/** (11) 91234-5678 */
export function maskPhoneBR(v: string): string {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function isValidPhoneBR(v: string): boolean {
  const d = onlyDigits(v);
  return d.length === 10 || d.length === 11;
}

/** Normalizes to 55 + DDD + number */
export function toE164BR(v: string): string {
  const d = onlyDigits(v);
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}

/** Old (ABC-1234) and Mercosul (ABC1D23) plates */
export function maskPlate(v: string): string {
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
  return s;
}

export function isValidPlate(v: string): boolean {
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(maskPlate(v));
}

export function maskCEP(v: string): string {
  const d = onlyDigits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function maskPhoneForDisplay(phone: string): string {
  const d = onlyDigits(phone);
  if (d.length < 8) return phone;
  return `${maskPhoneBR(d.replace(/^55/, "")).slice(0, -4)}****`;
}

export function whatsappLink(phone: string, message?: string): string {
  const base = `https://wa.me/${onlyDigits(phone)}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function orderNumber(n: number | string): string {
  return `#${String(n).padStart(6, "0")}`;
}
