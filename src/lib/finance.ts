import { MONTHS } from "./formatters";

export type TransactionType = "entrada" | "saida";

export interface Transaction {
  id: number;
  type: TransactionType;
  description: string;
  amount: number;
  category: string;
  /** Sempre YYYY-MM-DD. */
  date: string;
}

export type TransactionInput = Omit<Transaction, "id">;

/** month: 0 a 11, ou null para o ano inteiro. */
export interface Period {
  year: number;
  month: number | null;
}

export interface Totals {
  income: number;
  expense: number;
  balance: number;
  /** Parte da renda que sobrou. null quando não houve entrada. */
  savingsRate: number | null;
}

interface TransactionRow {
  id: number;
  type: string | null;
  description: string | null;
  amount: number | null;
  category: string | null;
  date: string | null;
  created_at: string;
}

/** Converte a linha do banco, inclusive registros antigos ("income"/"expense", valores negativos). */
export function normalizeTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type === "entrada" || row.type === "income" ? "entrada" : "saida",
    description: row.description?.trim() || "Sem descrição",
    amount: Math.abs(Number(row.amount) || 0),
    category: row.category?.trim() || "Outros",
    date: normalizeDate(row.date) ?? row.created_at.slice(0, 10),
  };
}

function normalizeDate(value: string | null): string | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const brazilian = value.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return brazilian ? `${brazilian[3]}-${brazilian[2]}-${brazilian[1]}` : null;
}

const yearOf = (t: Transaction) => Number(t.date.slice(0, 4));
const monthOf = (t: Transaction) => Number(t.date.slice(5, 7)) - 1;

export function filterByPeriod(transactions: Transaction[], { year, month }: Period): Transaction[] {
  return transactions.filter((t) => yearOf(t) === year && (month === null || monthOf(t) === month));
}

export function previousPeriod({ year, month }: Period): Period {
  if (month === null) return { year: year - 1, month: null };
  return month === 0 ? { year: year - 1, month: 11 } : { year, month: month - 1 };
}

export function periodLabel({ year, month }: Period): string {
  return month === null ? String(year) : `${MONTHS[month].toLowerCase()} de ${year}`;
}

export function getTotals(transactions: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === "entrada") income += t.amount;
    else expense += t.amount;
  }
  const balance = income - expense;
  return { income, expense, balance, savingsRate: income > 0 ? balance / income : null };
}

/** Variação relativa; null quando não há base de comparação. */
export function getChange(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

export interface MonthSummary {
  month: number;
  label: string;
  income: number;
  expense: number;
  balance: number;
}

export function getMonthlySummary(transactions: Transaction[], year: number): MonthSummary[] {
  const months = MONTHS.map((name, month) => ({ month, label: name.slice(0, 3), income: 0, expense: 0, balance: 0 }));
  for (const t of transactions) {
    if (yearOf(t) !== year) continue;
    const entry = months[monthOf(t)];
    if (t.type === "entrada") entry.income += t.amount;
    else entry.expense += t.amount;
    entry.balance = entry.income - entry.expense;
  }
  return months;
}

export interface CategoryTotal {
  category: string;
  total: number;
  share: number;
}

/** Saídas por categoria, da maior para a menor; o excedente é somado em "Demais categorias". */
export function getExpensesByCategory(transactions: Transaction[], limit = 6): CategoryTotal[] {
  const totals = new Map<string, number>();
  let sum = 0;
  for (const t of transactions) {
    if (t.type !== "saida") continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
    sum += t.amount;
  }
  if (sum === 0) return [];

  const ranked = [...totals].sort((a, b) => b[1] - a[1]);
  const visible = ranked.length > limit ? ranked.slice(0, limit - 1) : ranked;
  const rest = ranked.slice(visible.length).reduce((acc, [, total]) => acc + total, 0);
  if (rest > 0) visible.push(["Demais categorias", rest]);
  return visible.map(([category, total]) => ({ category, total, share: total / sum }));
}

/** Anos com lançamentos mais o atual, do mais recente para o mais antigo. */
export function getAvailableYears(transactions: Transaction[], currentYear = new Date().getFullYear()): number[] {
  return [...new Set([currentYear, ...transactions.map(yearOf)])].sort((a, b) => b - a);
}

export interface Position {
  quantity: number;
  purchase_price: number;
  current_price: number | null;
}

export interface PositionResult {
  invested: number;
  current: number;
  profit: number;
  /** Fração sobre o valor investido: 0.1 = 10%. */
  profitability: number;
}

export function getPositionResult(positions: Position[]): PositionResult {
  let invested = 0;
  let current = 0;
  for (const p of positions) {
    invested += p.quantity * p.purchase_price;
    current += p.quantity * (p.current_price ?? p.purchase_price);
  }
  const profit = current - invested;
  return { invested, current, profit, profitability: invested > 0 ? profit / invested : 0 };
}
