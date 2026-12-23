import { useMemo, useState } from "react";
import { ConfirmDelete } from "@/components/common/ConfirmDelete";
import { TransactionDialog } from "@/components/transactions/TransactionDialog";
import { useTransactions } from "@/hooks/useTransactions";
import type { Transaction } from "@/lib/finance";
import { CATEGORIES } from "@/lib/formatters";

/** Transações mais os diálogos de criar, editar e excluir, compartilhados entre as páginas. */
export function useTransactionEditor() {
  const { saveTransaction, deleteTransaction, ...query } = useTransactions();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const categories = useMemo(
    () => [...new Set([...CATEGORIES, ...query.transactions.map((t) => t.category)])].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [query.transactions],
  );

  const openForm = (transaction: Transaction | null) => {
    setEditing(transaction);
    setFormOpen(true);
  };

  const dialogs = (
    <>
      <TransactionDialog
        open={formOpen}
        transaction={editing}
        categories={categories}
        onOpenChange={setFormOpen}
        onSave={(input) => saveTransaction({ id: editing?.id, input })}
      />
      <ConfirmDelete
        title="Excluir transação?"
        itemName={deleting?.description ?? null}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && void deleteTransaction(deleting.id).catch(() => undefined)}
      />
    </>
  );

  return { ...query, categories, dialogs, create: () => openForm(null), edit: openForm, askDelete: setDeleting };
}
