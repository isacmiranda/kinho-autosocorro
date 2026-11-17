/** Browser-only helpers. Call from effects or event handlers. */
const ORDERS_KEY = "kinho.orders";
const ONBOARDING_KEY = "kinho.onboarding.done";
const COOKIES_KEY = "kinho.cookies";
const CUSTOMER_KEY = "kinho.customer";

export interface LocalOrderRef {
  token: string;
  numero: number;
  createdAt: string;
}

export function getLocalOrders(): LocalOrderRef[] {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function addLocalOrder(ref: LocalOrderRef) {
  const list = getLocalOrders().filter((o) => o.token !== ref.token);
  localStorage.setItem(ORDERS_KEY, JSON.stringify([ref, ...list].slice(0, 30)));
}

export function isOnboardingDone(): boolean {
  return localStorage.getItem(ONBOARDING_KEY) === "1";
}
export function setOnboardingDone() {
  localStorage.setItem(ONBOARDING_KEY, "1");
}

export interface CookiePrefs {
  essenciais: true;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
}
export function getCookiePrefs(): CookiePrefs | null {
  try {
    const v = localStorage.getItem(COOKIES_KEY);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
export function setCookiePrefs(p: Omit<CookiePrefs, "essenciais" | "decidedAt">) {
  localStorage.setItem(
    COOKIES_KEY,
    JSON.stringify({ essenciais: true, ...p, decidedAt: new Date().toISOString() }),
  );
  window.dispatchEvent(new Event("kinho:cookies"));
}
export function clearCookiePrefs() {
  localStorage.removeItem(COOKIES_KEY);
  window.dispatchEvent(new Event("kinho:cookies"));
}

export interface SavedCustomer {
  nome: string;
  telefone: string;
}
export function getSavedCustomer(): SavedCustomer | null {
  try {
    const v = localStorage.getItem(CUSTOMER_KEY);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
export function saveCustomer(c: SavedCustomer) {
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(c));
}

const VEHICLES_KEY = "kinho.vehicles";
export interface SavedVehicle {
  marca: string;
  modelo: string;
  placa: string;
}
export function getSavedVehicles(): SavedVehicle[] {
  try {
    return JSON.parse(localStorage.getItem(VEHICLES_KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function saveVehicle(v: SavedVehicle) {
  const list = getSavedVehicles().filter((x) => !(x.placa && x.placa === v.placa) && !(x.marca === v.marca && x.modelo === v.modelo && !v.placa));
  localStorage.setItem(VEHICLES_KEY, JSON.stringify([v, ...list].slice(0, 5)));
}
export function removeVehicle(index: number) {
  const list = getSavedVehicles();
  list.splice(index, 1);
  localStorage.setItem(VEHICLES_KEY, JSON.stringify(list));
}
