import { describe, expect, it } from "vitest";
import { transactionsToCsv } from "@/lib/csv";
import {
  filterByPeriod,
  getChange,
  getExpensesByCategory,
  getMonthlySummary,
  getPositionResult,
  getTotals,
  normalizeTransaction,
  previousPeriod,
  type Transaction,
} from "@/lib/finance";
import { formatDate, maskCurrencyInput, parseDecimal, todayISO } from "@/lib/formatters";
import { isAdult } from "@/lib/schemas";

const tx = (over: Partial<Transaction>): Transaction => ({
  id: 1, type: "saida", description: "Mercado", amount: 100, category: "Alimentação", date: "2026-03-10", ...over,
});
const row = { id: 1, type: "saida", description: "x", amount: 10, category: "Lazer", date: "2026-01-02", created_at: "2026-01-05T10:00:00Z" };

describe("normalizeTransaction", () => {
  it("lê os tipos e os valores negativos dos registros antigos", () => {
    expect(normalizeTransaction({ ...row, type: "income" }).type).toBe("entrada");
    expect(normalizeTransaction({ ...row, type: "expense", amount: -50 })).toMatchObject({ type: "saida", amount: 50 });
  });

  it("aceita datas em outros formatos e cai para a data de criação", () => {
    expect(normalizeTransaction({ ...row, date: "2026-01-02T03:00:00" }).date).toBe("2026-01-02");
    expect(normalizeTransaction({ ...row, date: "31/12/2025" }).date).toBe("2025-12-31");
    expect(normalizeTransaction({ ...row, date: "ontem" }).date).toBe("2026-01-05");
  });
});

describe("resumos", () => {
  const list = [
    tx({ id: 1, type: "entrada", amount: 1000, category: "Salário" }),
    tx({ id: 2, amount: 300 }),
    tx({ id: 3, amount: 100, category: "Lazer", date: "2026-04-01" }),
    tx({ id: 4, amount: 999, date: "2025-03-10" }),
  ];

  it("filtra por mês e por ano", () => {
    expect(filterByPeriod(list, { year: 2026, month: 2 }).map((t) => t.id)).toEqual([1, 2]);
    expect(filterByPeriod(list, { year: 2026, month: null })).toHaveLength(3);
  });

  it("calcula saldo e taxa de poupança", () => {
    expect(getTotals(filterByPeriod(list, { year: 2026, month: null }))).toEqual({ income: 1000, expense: 400, balance: 600, savingsRate: 0.6 });
    expect(getTotals([tx({})]).savingsRate).toBeNull();
  });

  it("soma por mês só o ano pedido", () => {
    const months = getMonthlySummary(list, 2026);
    expect(months[2]).toMatchObject({ income: 1000, expense: 300, balance: 700 });
    expect(months[3].expense).toBe(100);
  });

  it("ordena categorias e agrupa o excedente", () => {
    const many = [50, 40, 30, 20].map((amount, i) => tx({ id: i, amount, category: `C${i}` }));
    const result = getExpensesByCategory(many, 3);
    expect(result.map((c) => [c.category, c.total])).toEqual([["C0", 50], ["C1", 40], ["Demais categorias", 50]]);
    expect(result.reduce((sum, c) => sum + c.share, 0)).toBeCloseTo(1);
  });

  it("volta um período, inclusive na virada do ano", () => {
    expect(previousPeriod({ year: 2026, month: 0 })).toEqual({ year: 2025, month: 11 });
    expect(previousPeriod({ year: 2026, month: null })).toEqual({ year: 2025, month: null });
    expect(getChange(150, 100)).toBe(0.5);
    expect(getChange(150, 0)).toBeNull();
  });
});

it("calcula a rentabilidade da carteira como fração do investido", () => {
  const result = getPositionResult([
    { quantity: 10, purchase_price: 10, current_price: 12 },
    { quantity: 1, purchase_price: 100, current_price: null },
  ]);
  expect(result).toEqual({ invested: 200, current: 220, profit: 20, profitability: 0.1 });
});

describe("formatação", () => {
  it("usa a data local, sem adiantar o dia à noite", () => {
    expect(todayISO(new Date(2026, 11, 23, 23, 30))).toBe("2026-12-23");
    expect(formatDate("2026-03-01")).toBe("01/03/2026");
  });

  it("lê e mascara valores em reais", () => {
    expect(maskCurrencyInput("123456")).toBe("1.234,56");
    expect(parseDecimal("1.234,56")).toBe(1234.56);
    expect(parseDecimal("0.5")).toBe(0.5);
    expect(parseDecimal("")).toBeNaN();
  });

  it("confere a idade pelo dia do aniversário", () => {
    const today = new Date(2026, 11, 23);
    expect(isAdult("2008-12-23", today)).toBe(true);
    expect(isAdult("2008-12-24", today)).toBe(false);
  });
});

it("exporta CSV sem permitir fórmulas", () => {
  const csv = transactionsToCsv([tx({ description: '=HYPERLINK("x");1', amount: 12.5 })]);
  expect(csv.split("\r\n")[1]).toBe(`10/03/2026;"'=HYPERLINK(""x"");1";Alimentação;Saída;-12,50`);
});
