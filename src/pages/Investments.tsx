import { useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { ConfirmDelete } from "@/components/common/ConfirmDelete";
import { PageSkeleton } from "@/components/common/Loading";
import { Panel } from "@/components/common/Panel";
import { RankedBars } from "@/components/common/RankedBars";
import { StateMessage } from "@/components/common/StateMessage";
import { InvestmentDialog } from "@/components/investments/InvestmentDialog";
import { PortfolioTable } from "@/components/investments/PortfolioTable";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useInvestments } from "@/hooks/useInvestments";
import { getPositionResult } from "@/lib/finance";
import { formatCurrency, formatPercent, formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { hasMarketPrice, INVESTMENT_TYPES, type Investment } from "@/services/investments";

export default function Investments() {
  const { investments, isLoading, isError, refetch, saveInvestment, deleteInvestment, refreshPrices, isRefreshing } = useInvestments();
  const [editing, setEditing] = useState<Investment | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Investment | null>(null);

  const total = useMemo(() => getPositionResult(investments), [investments]);
  const allocation = useMemo(
    () =>
      Object.entries(INVESTMENT_TYPES)
        .map(([type, label]) => ({ label, value: getPositionResult(investments.filter((i) => i.type === type)).current }))
        .filter((item) => item.value > 0)
        .sort((a, b) => b.value - a.value)
        .map((item) => ({ ...item, share: item.value / total.current })),
    [investments, total.current],
  );

  const openForm = (investment: Investment | null) => {
    setEditing(investment);
    setFormOpen(true);
  };

  if (isLoading) return <PageSkeleton />;

  if (isError) {
    return (
      <Panel>
        <StateMessage
          title="Não foi possível carregar sua carteira"
          description="Verifique sua conexão e tente de novo."
          action={<Button onClick={() => void refetch()}>Tentar de novo</Button>}
        />
      </Panel>
    );
  }

  const newButton = (
    <Button onClick={() => openForm(null)} className="flex-1 sm:flex-none">
      <Plus /> Novo investimento
    </Button>
  );
  const resultColor = cn(total.profit > 0 && "text-primary", total.profit < 0 && "text-negative");

  return (
    <div className="space-y-6">
      <PageHeader title="Investimentos">
        {investments.some((i) => hasMarketPrice(i.type)) && (
          <Button variant="outline" className="flex-1 bg-card sm:flex-none" onClick={() => refreshPrices()} disabled={isRefreshing}>
            <RefreshCw className={cn(isRefreshing && "animate-spin")} /> Atualizar cotações
          </Button>
        )}
        {investments.length > 0 && newButton}
      </PageHeader>

      {investments.length === 0 ? (
        <Panel>
          <StateMessage
            title="Sua carteira está vazia"
            description="Adicione ações, fundos, criptomoedas ou renda fixa para acompanhar o resultado em um só lugar."
            action={newButton}
          />
        </Panel>
      ) : (
        <>
          <section className="grid rounded-lg border bg-card sm:grid-cols-3" aria-label="Resumo da carteira">
            <div className="p-5">
              <p className="text-sm text-muted-foreground">Valor atual</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{formatCurrency(total.current)}</p>
            </div>
            <div className="border-t p-5 sm:border-l sm:border-t-0">
              <p className="text-sm text-muted-foreground">Total investido</p>
              <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">{formatCurrency(total.invested)}</p>
            </div>
            <div className="border-t p-5 sm:border-l sm:border-t-0">
              <p className="text-sm text-muted-foreground">Resultado</p>
              <p className={cn("mt-1 text-xl font-semibold tabular-nums tracking-tight", resultColor)}>{formatSignedCurrency(total.profit)}</p>
              <p className="mt-1 text-sm tabular-nums text-muted-foreground">
                {formatPercent(total.profitability, { signed: true })} sobre o investido
              </p>
            </div>
          </section>

          <Panel title="Carteira" description={`${investments.length} ${investments.length === 1 ? "ativo" : "ativos"}`}>
            <PortfolioTable investments={investments} onEdit={openForm} onDelete={setDeleting} />
          </Panel>
          <Panel title="Distribuição por tipo">
            <RankedBars items={allocation} color="hsl(var(--chart-income))" />
          </Panel>
        </>
      )}

      <InvestmentDialog
        open={formOpen}
        investment={editing}
        onOpenChange={setFormOpen}
        onSave={(input) => saveInvestment({ id: editing?.id, input })}
      />
      <ConfirmDelete
        title="Excluir investimento?"
        itemName={deleting?.name ?? null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && void deleteInvestment(deleting.id).catch(() => undefined)}
      />
    </div>
  );
}
