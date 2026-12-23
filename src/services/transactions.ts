import { supabase } from "@/integrations/supabase/client";
import { normalizeTransaction, type Transaction, type TransactionInput } from "@/lib/finance";

const COLUMNS = "id, type, description, amount, category, date, created_at";
const PAGE_SIZE = 1000; // limite de linhas por resposta do Supabase

export async function listTransactions(userId: string): Promise<Transaction[]> {
  const all: Transaction[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("transactions")
      .select(COLUMNS)
      .eq("user_id", userId)
      .order("id", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    all.push(...data.map(normalizeTransaction));
    if (data.length < PAGE_SIZE) return sortTransactions(all);
  }
}

export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export async function createTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .insert({ ...input, user_id: userId })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  return normalizeTransaction(data);
}

export async function updateTransaction(id: number, input: TransactionInput): Promise<Transaction> {
  const { data, error } = await supabase.from("transactions").update(input).eq("id", id).select(COLUMNS).single();
  if (error) throw error;
  return normalizeTransaction(data);
}

export async function deleteTransaction(id: number): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}
