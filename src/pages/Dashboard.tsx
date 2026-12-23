import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { PageSkeleton } from "@/components/common/Loading";
import { Panel } from "@/components/common/Panel";
import { PeriodPicker } from "@/components/common/PeriodPicker";
import { RankedBars } from "@/components/common/RankedBars";
import { StateMessage } from "@/components/common/StateMessage";
import { CashFlowChart } from "@/components/dashboard/CashFlowChart";
import { MonthlyTable } from "@/components/dashboard/MonthlyTable";
import { PeriodSummary } from "@/components/dashboard/PeriodSummary";
import { PageHeader } from "@/components/layout/PageHeader";
import { TransactionRows } from "@/components/transactions/TransactionRows";
import { Button } from "@/components/ui/button";
import { useTransactionEditor } from "@/hooks/useTransactionEditor";
import {
  filterByPeriod,
  getAvailableYears,
  getExpensesByCategory,
  getMonthlySummary,
  getTotals,
  periodLabel,
  previousPeriod,
  type Period,
} from "@/lib/finance";

const RECENT_COUNT = 8;

export default function Dashboard() {
  const { transactions, isLoading, isError, refetch, dialogs, create, edit, askDelete } = useTransactionEditor();
  const [period, setPeriod] = useState<Period>({ year: new Date().getFullYear(), month: null });

  const view = useMemo(() => {
    const inPeriod = filterByPeriod(transactions, period);
    const previous = previousPeriod(period);
    return {
      inPeriod,
      totals: getTotals(inPeriod),
      previousTotals: getTotals(filterByPeriod(transactions, previous)),
      previousLabel: periodLabel(previous),
      overallBalance: getTotals(transactions).balance,
      months: getMonthlySummary(transactions, period.year),
      categories: getExpensesByCategory(inPeriod),
      years: getAvailableYears(transactions),
    };
  }, [transactions, period]);

  if (isLoading) return <PageSkeleton />;

  if (isError) {
    return (
      <Panel>
        <StateMessage
          title="Não foi possível carregar suas transações"
          description="Verifique sua conexão e tente de novo."
          action={<Button onClick={() => void refetch()}>Tentar de novo</Button>}
        />
      </Panel>
    );
  }

  const newButton = (
    <Button onClick={create} className="flex-1 sm:flex-none">
      <Plus /> Nova transação
    </Button>
  );

  if (transactions.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Visão geral" />
        <Panel>
          <StateMessage
            title="Comece pela sua primeira transação"
            description="Registre um gasto ou uma entrada e veja aqui o saldo, a taxa de poupança e os gastos por categoria."
            action={newButton}
          />
        </Panel>
        {dialogs}
      </div>
    );
  }

  const [topCategory] = view.categories;
  const hasYearData = view.months.some((m) => m.income > 0 || m.expense > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Visão geral" description={`Seu dinheiro em ${periodLabel(period)}`}>
        <PeriodPicker period={period} years={view.years} onChange={setPeriod} />
        {newButton}
      </PageHeader>

      <PeriodSummary
        current={view.totals}
        previous={view.previousTotals}
        previousLabel={view.previousLabel}
        overallBalance={view.overallBalance}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Entradas e saídas" description={`Mês a mês em ${period.year}`} className="lg:col-span-3">
          {hasYearData ? <CashFlowChart data={view.months} /> : <StateMessage title={`Nenhum lançamento em ${period.year}`} />}
        </Panel>
        <Panel
          title="Gastos por categoria"
          description={topCategory && `${topCategory.category} é o maior gasto do período`}
          className="lg:col-span-2"
        >
          {topCategory ? (
            <RankedBars
              color="hsl(var(--chart-expense))"
              items={view.categories.map(({ category, total, share }) => ({ label: category, value: total, share }))}
            />
          ) : (
            <StateMessage title="Nenhuma saída no período" />
          )}
        </Panel>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel
          title="Últimas transações"
          action={
            <Link
              to={`/transactions?ano=${period.year}${period.month === null ? "" : `&mes=${period.month + 1}`}`}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Ver todas
            </Link>
          }
        >
          <div className="pt-2">
            {view.inPeriod.length > 0 ? (
              <TransactionRows transactions={view.inPeriod.slice(0, RECENT_COUNT)} onEdit={edit} onDelete={askDelete} />
            ) : (
              <StateMessage title="Nenhuma transação no período" />
            )}
          </div>
        </Panel>
        <Panel title="Resumo por mês" description={`Meses com lançamentos em ${period.year}`}>
          {hasYearData ? <MonthlyTable data={view.months} year={period.year} /> : <StateMessage title="Nada por aqui ainda" />}
        </Panel>
      </div>
      {dialogs}
    </div>
  );
}
