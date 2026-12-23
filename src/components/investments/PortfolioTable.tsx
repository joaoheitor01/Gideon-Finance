import { RowActions } from "@/components/common/RowActions";
import { getPositionResult } from "@/lib/finance";
import { formatCurrency, formatPercent, formatQuantity, formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { INVESTMENT_TYPES, type Investment } from "@/services/investments";

interface PortfolioTableProps {
  investments: Investment[];
  onEdit: (investment: Investment) => void;
  onDelete: (investment: Investment) => void;
}

const resultClass = (value: number) => cn("font-medium tabular-nums", value > 0 && "text-primary", value < 0 && "text-negative");

export function PortfolioTable({ investments, onEdit, onDelete }: PortfolioTableProps) {
  const rows = investments.map((investment) => ({ investment, result: getPositionResult([investment]) }));

  return (
    <>
      <div className="hidden overflow-x-auto px-5 py-3 md:block">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Ativo</th>
              <th className="py-2 pr-4 text-right font-medium">Quantidade</th>
              <th className="py-2 pr-4 text-right font-medium">Preço pago</th>
              <th className="py-2 pr-4 text-right font-medium">Preço atual</th>
              <th className="py-2 pr-4 text-right font-medium">Valor atual</th>
              <th className="py-2 pr-4 text-right font-medium">Resultado</th>
              <th className="py-2">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ investment: i, result }) => (
              <tr key={i.id} className="border-b last:border-0">
                <td className="max-w-[14rem] py-2.5 pr-4">
                  <span className="block truncate font-medium">{i.name}</span>
                  <span className="text-muted-foreground">{INVESTMENT_TYPES[i.type] ?? i.type}</span>
                </td>
                <td className="py-2.5 pr-4 text-right tabular-nums">{formatQuantity(i.quantity)}</td>
                <td className="py-2.5 pr-4 text-right tabular-nums">{formatCurrency(i.purchase_price)}</td>
                <td className="py-2.5 pr-4 text-right tabular-nums">{formatCurrency(i.current_price ?? i.purchase_price)}</td>
                <td className="py-2.5 pr-4 text-right font-medium tabular-nums">{formatCurrency(result.current)}</td>
                <td className="py-2.5 pr-4 text-right">
                  <span className={cn("block", resultClass(result.profit))}>{formatSignedCurrency(result.profit)}</span>
                  <span className="tabular-nums text-muted-foreground">{formatPercent(result.profitability, { signed: true })}</span>
                </td>
                <td className="py-2.5 text-right">
                  <RowActions label={i.name} onEdit={() => onEdit(i)} onDelete={() => onDelete(i)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y pt-2 md:hidden">
        {rows.map(({ investment: i, result }) => (
          <li key={i.id} className="flex items-center gap-3 py-3 pl-5 pr-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{i.name}</p>
              <p className="truncate text-muted-foreground">
                {formatQuantity(i.quantity)} a {formatCurrency(i.current_price ?? i.purchase_price)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-medium tabular-nums">{formatCurrency(result.current)}</p>
              <p className={resultClass(result.profit)}>{formatPercent(result.profitability, { signed: true })}</p>
            </div>
            <RowActions label={i.name} onEdit={() => onEdit(i)} onDelete={() => onDelete(i)} />
          </li>
        ))}
      </ul>
    </>
  );
}
