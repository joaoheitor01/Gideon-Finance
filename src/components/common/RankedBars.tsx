import { formatCurrency, formatPercent } from "@/lib/formatters";

interface RankedBarsProps {
  items: { label: string; value: number; share: number }[];
  color: string;
}

/** Ranking em barras horizontais: o nome e o valor ficam sempre visíveis. */
export function RankedBars({ items, color }: RankedBarsProps) {
  const max = Math.max(...items.map((item) => item.value), 0);
  return (
    <ol className="space-y-4 p-5">
      {items.map(({ label, value, share }) => (
        <li key={label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{label}</span>
            <span className="shrink-0 tabular-nums">
              {formatCurrency(value)} <span className="inline-block w-12 text-right text-muted-foreground">{formatPercent(share)}</span>
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-muted">
            <div className="h-full rounded-full" style={{ width: `${max > 0 ? (value / max) * 100 : 0}%`, backgroundColor: color }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
