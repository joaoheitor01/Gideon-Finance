import type { Transaction } from "./finance";
import { formatDate } from "./formatters";

function escapeCell(value: string): string {
  // Um texto iniciado por =, +, - ou @ seria executado como fórmula pela planilha.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV no padrão do Excel em português: ponto e vírgula e vírgula decimal. */
export function transactionsToCsv(transactions: Transaction[]): string {
  const rows = transactions.map((t) =>
    [
      formatDate(t.date),
      escapeCell(t.description),
      escapeCell(t.category),
      t.type === "entrada" ? "Entrada" : "Saída",
      (t.type === "entrada" ? t.amount : -t.amount).toFixed(2).replace(".", ","),
    ].join(";"),
  );
  return ["Data;Descrição;Categoria;Tipo;Valor", ...rows].join("\r\n");
}

export function downloadCsv(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob(["\ufeff", content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
