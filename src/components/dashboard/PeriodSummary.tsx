import { getChange, type Totals } from "@/lib/finance";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface PeriodSummaryProps {
  current: Totals;
  previous: Totals;
  previousLabel: string;
  /** Saldo somando todos os lançamentos, de qualquer data. */
  overallBalance: number;
}

function comparison(current: number, previous: number, label: string): string {
  const change = getChange(current, previous);
  return change === null ? `Sem dados de ${label} para comparar` : `${formatPercent(change, { signed: true })} em relação a ${label}`;
}

function savingsHint(rate: number | null): string {
  if (rate === null) return "Registre entradas para calcular";
  return rate < 0 ? "Você gastou mais do que ganhou" : "Parte da renda que sobrou";
}

export function PeriodSummary({ current, previous, previousLabel, overallBalance }: PeriodSummaryProps) {
  const { savingsRate } = current;
  const valueClass = "mt-1 text-lg font-semibold sm:text-xl tabular-nums tracking-tight";

  return (
    <section className="grid grid-cols-2 rounded-lg border bg-card lg:grid-cols-[1.4fr_1fr_1fr_1fr]" aria-label="Resumo do período">
      <div className="col-span-2 p-4 sm:p-5 lg:col-span-1">
        <p className="text-sm text-muted-foreground">Saldo do período</p>
        <p className={cn("mt-1 text-3xl font-semibold tabular-nums tracking-tight", current.balance < 0 && "text-negative")}>
          {formatCurrency(current.balance)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Acumulado: {formatCurrency(overallBalance)}</p>
      </div>
      <div className="border-t p-4 sm:p-5 lg:border-l lg:border-t-0">
        <p className="text-sm text-muted-foreground">Entradas</p>
        <p className={valueClass}>{formatCurrency(current.income)}</p>
        <p className="mt-2 text-sm text-muted-foreground">{comparison(current.income, previous.income, previousLabel)}</p>
      </div>
      <div className="border-l border-t p-4 sm:p-5 lg:border-t-0">
        <p className="text-sm text-muted-foreground">Saídas</p>
        <p className={valueClass}>{formatCurrency(current.expense)}</p>
        <p className="mt-2 text-sm text-muted-foreground">{comparison(current.expense, previous.expense, previousLabel)}</p>
      </div>
      <div className="col-span-2 border-t p-4 sm:p-5 lg:col-span-1 lg:border-l lg:border-t-0">
        <p className="text-sm text-muted-foreground">Taxa de poupança</p>
        <p className={cn(valueClass, (savingsRate ?? 0) < 0 && "text-negative")}>
          {savingsRate === null ? "Sem renda" : formatPercent(savingsRate)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{savingsHint(savingsRate)}</p>
      </div>
    </section>
  );
}
