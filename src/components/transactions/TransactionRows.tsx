import { RowActions } from "@/components/common/RowActions";
import type { Transaction } from "@/lib/finance";
import { formatDate, formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface TransactionRowsProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionRows({ transactions, onEdit, onDelete }: TransactionRowsProps) {
  return (
    <ul className="divide-y">
      {transactions.map((t) => (
        <li key={t.id} className="flex items-center gap-3 py-3 pl-5 pr-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{t.description}</p>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {formatDate(t.date)}, {t.category}
            </p>
          </div>
          <span className={cn("shrink-0 text-sm font-medium tabular-nums", t.type === "entrada" && "text-primary")}>
            {formatSignedCurrency(t.type === "entrada" ? t.amount : -t.amount)}
          </span>
          <RowActions label={t.description} onEdit={() => onEdit(t)} onDelete={() => onDelete(t)} />
        </li>
      ))}
    </ul>
  );
}
