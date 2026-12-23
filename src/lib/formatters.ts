const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const signedCurrency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", signDisplay: "exceptZero" });
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const quantity = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 });

export const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export const CATEGORIES = [
  "Alimentação", "Transporte", "Moradia", "Lazer", "Saúde",
  "Educação", "Salário", "Investimentos", "Outros",
];

export const formatCurrency = (value: number) => currency.format(value);
/** Com sinal explícito: "+R$ 10,00" ou "-R$ 10,00". */
export const formatSignedCurrency = (value: number) => signedCurrency.format(value);
export const formatCompact = (value: number) => compact.format(value);
export const formatDecimal = (value: number) => decimal.format(value);
export const formatQuantity = (value: number) => quantity.format(value);

/** Recebe uma fração: 0.125 vira "12,5%". */
export function formatPercent(ratio: number, { signed = false } = {}): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(ratio);
}

/** "2026-03-09" vira "09/03/2026", sem passar por fuso horário. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** Data de hoje no fuso do usuário (toISOString usaria UTC e adiantaria um dia à noite). */
export function todayISO(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Máscara de dinheiro: os dígitos entram como centavos. */
export function maskCurrencyInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 13);
  return digits ? decimal.format(Number(digits) / 100) : "";
}

/** Lê "1.234,56", "1234,56" ou "1234.56". Devolve NaN se não for número. */
export function parseDecimal(raw: string): number {
  const text = raw.trim();
  if (!text) return NaN;
  return Number(text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}
