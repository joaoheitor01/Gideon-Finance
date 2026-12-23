import { Link } from "react-router-dom";
import type { MonthSummary } from "@/lib/finance";
import { formatCurrency, MONTHS } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export function MonthlyTable({ data, year }: { data: MonthSummary[]; year: number }) {
  const active = data.filter((m) => m.income > 0 || m.expense > 0);
  return (
    <div className="overflow-x-auto px-5 py-3">
      <table className="w-full whitespace-nowrap text-[13px] sm:text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="py-2 pr-2 sm:pr-4 font-medium">Mês</th>
            <th className="py-2 pr-2 sm:pr-4 text-right font-medium">Entradas</th>
            <th className="py-2 pr-2 sm:pr-4 text-right font-medium">Saídas</th>
            <th className="py-2 text-right font-medium">Saldo</th>
          </tr>
        </thead>
        <tbody>
          {active.map((m) => (
            <tr key={m.month} className="border-b last:border-0">
              <td className="py-2.5 pr-2 sm:pr-4">
                <Link to={`/transactions?ano=${year}&mes=${m.month + 1}`} className="font-medium underline-offset-4 hover:underline">
                  {MONTHS[m.month]}
                </Link>
              </td>
              <td className="py-2.5 pr-2 sm:pr-4 text-right tabular-nums">{formatCurrency(m.income)}</td>
              <td className="py-2.5 pr-2 sm:pr-4 text-right tabular-nums">{formatCurrency(m.expense)}</td>
              <td className={cn("py-2.5 text-right font-medium tabular-nums", m.balance < 0 && "text-negative")}>
                {formatCurrency(m.balance)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
