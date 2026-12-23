import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import type { MonthSummary } from "@/lib/finance";
import { formatCompact, formatCurrency, MONTHS } from "@/lib/formatters";

const SERIES = [
  { key: "income", label: "Entradas", color: "hsl(var(--chart-income))" },
  { key: "expense", label: "Saídas", color: "hsl(var(--chart-expense))" },
] as const;

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  const month = payload?.[0]?.payload as MonthSummary | undefined;
  if (!active || !month) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-md">
      <p className="mb-1 font-medium">{MONTHS[month.month]}</p>
      {SERIES.map(({ key, label, color }) => (
        <p key={key} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-muted-foreground">{label}</span>
          <span className="ml-auto pl-4 tabular-nums">{formatCurrency(month[key])}</span>
        </p>
      ))}
      <p className="mt-1 flex border-t pt-1">
        <span className="text-muted-foreground">Saldo</span>
        <span className="ml-auto pl-4 tabular-nums">{formatCurrency(month.balance)}</span>
      </p>
    </div>
  );
}

export function CashFlowChart({ data }: { data: MonthSummary[] }) {
  const axis = { fill: "hsl(var(--muted-foreground))", fontSize: 12 };
  return (
    <div className="p-5">
      <ul className="mb-4 flex gap-5 text-sm text-muted-foreground">
        {SERIES.map(({ key, label, color }) => (
          <li key={key} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </li>
        ))}
      </ul>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={axis} tickLine={false} axisLine={false} width={48} tickFormatter={formatCompact} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "hsl(var(--muted))", opacity: 0.6 }} />
            {SERIES.map(({ key, label, color }) => (
              <Bar key={key} dataKey={key} name={label} fill={color} radius={[4, 4, 0, 0]} maxBarSize={18} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
