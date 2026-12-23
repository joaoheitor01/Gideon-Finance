import { useMemo, useState } from "react";
import { Download, Plus, Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { PageSkeleton } from "@/components/common/Loading";
import { Panel } from "@/components/common/Panel";
import { PeriodPicker } from "@/components/common/PeriodPicker";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import { StateMessage } from "@/components/common/StateMessage";
import { PageHeader } from "@/components/layout/PageHeader";
import { TransactionRows } from "@/components/transactions/TransactionRows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTransactionEditor } from "@/hooks/useTransactionEditor";
import { downloadCsv, transactionsToCsv } from "@/lib/csv";
import { filterByPeriod, getAvailableYears, getTotals, type Period, type TransactionType } from "@/lib/finance";
import { formatCurrency } from "@/lib/formatters";

const PAGE_SIZE = 50;
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** O período fica na URL, para a página poder ser aberta já filtrada. */
function readPeriod(params: URLSearchParams): Period {
  const year = Number(params.get("ano"));
  const month = Number(params.get("mes"));
  return {
    year: year >= 1900 && year <= 9999 ? year : new Date().getFullYear(),
    month: month >= 1 && month <= 12 ? month - 1 : null,
  };
}

export default function Transactions() {
  const { transactions, categories, isLoading, isError, refetch, dialogs, create, edit, askDelete } = useTransactionEditor();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<TransactionType | "all">("all");
  const [category, setCategory] = useState("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const { year, month } = readPeriod(params);

  const filtered = useMemo(() => {
    const term = normalize(search.trim());
    return filterByPeriod(transactions, { year, month }).filter(
      (t) =>
        (type === "all" || t.type === type) &&
        (category === "all" || t.category === category) &&
        (!term || normalize(`${t.description} ${t.category}`).includes(term)),
    );
  }, [transactions, year, month, type, category, search]);

  const years = useMemo(() => [...new Set([...getAvailableYears(transactions), year])].sort((a, b) => b - a), [transactions, year]);
  const totals = getTotals(filtered);

  const changePeriod = (period: Period) => {
    setVisible(PAGE_SIZE);
    setParams({ ano: String(period.year), ...(period.month !== null && { mes: String(period.month + 1) }) }, { replace: true });
  };

  const clearFilters = () => {
    setSearch("");
    setType("all");
    setCategory("all");
  };

  const exportCsv = () => {
    const suffix = month === null ? year : `${year}-${String(month + 1).padStart(2, "0")}`;
    downloadCsv(`gideon-transacoes-${suffix}.csv`, transactionsToCsv(filtered));
  };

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

  const hasFilters = search !== "" || type !== "all" || category !== "all";

  return (
    <div className="space-y-6">
      <PageHeader title="Transações">
        <PeriodPicker period={{ year, month }} years={years} onChange={changePeriod} />
        <Button variant="outline" onClick={exportCsv} disabled={filtered.length === 0} className="flex-1 bg-card sm:flex-none">
          <Download /> Exportar CSV
        </Button>
        <Button onClick={create} className="flex-1 sm:flex-none">
          <Plus /> Nova transação
        </Button>
      </PageHeader>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_13rem]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por descrição ou categoria"
            aria-label="Buscar transações"
            className="bg-card pl-9"
          />
        </div>
        <SegmentedControl
          label="Filtrar por tipo"
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: "Todas" },
            { value: "entrada", label: "Entradas" },
            { value: "saida", label: "Saídas" },
          ]}
        />
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="bg-card" aria-label="Categoria">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {categories.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Panel>
        {filtered.length === 0 ? (
          <StateMessage
            title={hasFilters ? "Nada encontrado com esses filtros" : "Nenhuma transação neste período"}
            action={
              hasFilters ? (
                <Button variant="outline" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              ) : (
                <Button onClick={create}>
                  <Plus /> Nova transação
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-x-6 gap-y-1 border-b px-5 py-3 text-sm text-muted-foreground">
              <span>
                {filtered.length} {filtered.length === 1 ? "transação" : "transações"}
              </span>
              <span>
                Entradas <strong className="font-medium tabular-nums text-foreground">{formatCurrency(totals.income)}</strong>
              </span>
              <span>
                Saídas <strong className="font-medium tabular-nums text-foreground">{formatCurrency(totals.expense)}</strong>
              </span>
              <span>
                Saldo <strong className="font-medium tabular-nums text-foreground">{formatCurrency(totals.balance)}</strong>
              </span>
            </div>
            <TransactionRows transactions={filtered.slice(0, visible)} onEdit={edit} onDelete={askDelete} />
            {filtered.length > visible && (
              <div className="border-t p-3 text-center">
                <Button variant="ghost" onClick={() => setVisible(visible + PAGE_SIZE)}>
                  Mostrar mais
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
      {dialogs}
    </div>
  );
}
