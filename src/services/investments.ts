import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Investment = Tables<"investments">;

export interface InvestmentInput {
  name: string;
  type: string;
  quantity: number;
  purchase_price: number;
  current_price: number;
  purchase_date: string;
}

export const INVESTMENT_TYPES: Record<string, string> = {
  acao: "Ações",
  fii: "Fundos imobiliários",
  etf: "ETFs",
  cripto: "Criptomoedas",
  renda_fixa: "Renda fixa",
  outros: "Outros",
};

/** Tipos com preço de mercado. Renda fixa e outros são atualizados à mão. */
export const hasMarketPrice = (type: string) => ["acao", "fii", "etf", "cripto"].includes(type);

export async function listInvestments(userId: string): Promise<Investment[]> {
  const { data, error } = await supabase
    .from("investments")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createInvestment(userId: string, input: InvestmentInput): Promise<Investment> {
  const { data, error } = await supabase
    .from("investments")
    .insert({ ...input, user_id: userId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateInvestment(id: string, input: Partial<InvestmentInput>): Promise<Investment> {
  const { data, error } = await supabase
    .from("investments")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteInvestment(id: string): Promise<void> {
  const { error } = await supabase.from("investments").delete().eq("id", id);
  if (error) throw error;
}
