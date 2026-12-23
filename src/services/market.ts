import { supabase } from "@/integrations/supabase/client";

export interface TickerResult {
  ticker: string;
  name: string;
  type: string;
  price: number | null;
}

export interface QuotesResult {
  prices: Record<string, number>;
  missing: string[];
  reason?: string;
}

async function request<T>(params: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(`/api/market?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    signal,
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.error ?? "Serviço de cotações indisponível no momento.");
  return body as T;
}

export const searchTickers = (query: string, signal?: AbortSignal) =>
  request<{ results: TickerResult[] }>({ action: "search", q: query }, signal).then((r) => r.results);

export const getQuotes = (symbols: string[]) => request<QuotesResult>({ action: "quote", symbols: symbols.join(",") });

export const getHistoricalPrice = (symbol: string, date: string) =>
  request<{ price: number | null }>({ action: "history", symbol, date }).then((r) => r.price);
