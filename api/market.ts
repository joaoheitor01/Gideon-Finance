/**
 * Proxy de cotações. Mantém o token da brapi no servidor e só atende usuários logados.
 *
 *   GET /api/market?action=search&q=PETR
 *   GET /api/market?action=quote&symbols=PETR4,BTC
 *   GET /api/market?action=history&symbol=PETR4&date=2026-01-15
 *
 * Ações, FIIs e ETFs vêm da brapi; criptomoedas, da API pública do Mercado Bitcoin.
 */
const BRAPI = "https://brapi.dev/api";
const MERCADO_BITCOIN = "https://api.mercadobitcoin.net/api/v4";
const CRYPTO = new Set(["BTC", "ETH", "SOL", "XRP", "ADA", "DOGE", "LTC", "USDT", "USDC", "BNB", "DOT", "AVAX", "LINK"]);
const SYMBOL = /^[A-Z0-9]{2,12}$/;
/** Mercado fracionário: SBFG3F tem a mesma referência de preço de SBFG3. */
const wholeLot = (symbol: string) => symbol.replace(/^([A-Z]{4}\d{1,2})F$/, "$1");
const MAX_SYMBOLS = 30;
const TIMEOUT_MS = 8000;

class ProviderError extends Error {}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, max-age=60" },
  });

const fail = (status: number, message: string) => json({ error: message }, status);

async function isAuthenticated(request: Request): Promise<boolean> {
  const authorization = request.headers.get("authorization");
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!authorization?.startsWith("Bearer ") || !url || !key) return false;

  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: authorization },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return response.ok;
}

async function brapi(path: string): Promise<any> {
  const token = process.env.BRAPI_TOKEN;
  const response = await fetch(`${BRAPI}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if ([401, 402, 403, 429].includes(response.status)) {
    console.warn(`brapi respondeu ${response.status} para ${path}`);
    if (!token) throw new ProviderError("Cotações ainda não configuradas.");
    if (response.status === 401) throw new ProviderError("A chave de cotações é inválida ou foi desativada.");
    if (response.status === 429) throw new ProviderError("Limite de consultas atingido. Tente mais tarde.");
    throw new ProviderError("O plano atual de cotações não cobre esta consulta.");
  }
  if (response.status === 400 || response.status === 404) return null;
  if (!response.ok) throw new ProviderError("Serviço de cotações indisponível no momento.");
  return response.json();
}

async function mercadoBitcoin(path: string): Promise<any> {
  const response = await fetch(`${MERCADO_BITCOIN}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new ProviderError("Serviço de cotações indisponível no momento.");
  return response.json();
}

async function quote(symbol: string): Promise<number | null> {
  if (CRYPTO.has(symbol)) {
    const [ticker] = await mercadoBitcoin(`/tickers?symbols=${symbol}-BRL`);
    return Number(ticker?.last) || null;
  }
  // Uma chamada por ativo: o plano gratuito da brapi não aceita lote.
  const data = await brapi(`/quote/${wholeLot(symbol)}`);
  return Number(data?.results?.[0]?.regularMarketPrice) || null;
}

async function quotes(symbols: string[]) {
  const settled = await Promise.allSettled(symbols.map(quote));
  const prices: Record<string, number> = {};
  let reason: string | undefined;

  settled.forEach((result, index) => {
    if (result.status === "fulfilled") {
      if (result.value != null) prices[symbols[index]] = result.value;
    } else {
      reason ??= result.reason instanceof ProviderError ? result.reason.message : "Serviço de cotações indisponível no momento.";
    }
  });
  return { prices, missing: symbols.filter((symbol) => !(symbol in prices)), reason };
}

async function search(query: string) {
  const crypto = [...CRYPTO]
    .filter((symbol) => symbol.startsWith(query))
    .map((symbol) => ({ ticker: symbol, name: "Criptomoeda", type: "cripto", price: null }));

  try {
    const data = await brapi(`/quote/list?search=${encodeURIComponent(query)}&limit=10`);
    const found: { stock: string; name: string; type: string; close: number | null }[] = data?.stocks ?? [];
    const stocks = found
      .filter((item) => item.stock === wholeLot(item.stock) || item.stock === query)
      .map((item) => ({ ticker: item.stock, name: item.name, type: item.type === "fund" ? "fii" : "acao", price: item.close }));
    return [...crypto, ...stocks];
  } catch (error) {
    if (crypto.length > 0) return crypto;
    throw error;
  }
}

function historyRange(date: string): string {
  const days = (Date.now() - Date.parse(date)) / 86_400_000;
  if (days <= 25) return "1mo";
  if (days <= 85) return "3mo";
  if (days <= 360) return "1y";
  if (days <= 1800) return "5y";
  return "max";
}

/** Fechamento na data ou no último pregão anterior a ela. */
async function history(symbol: string, date: string): Promise<number | null> {
  const endOfDay = Math.floor(Date.parse(`${date}T23:59:59-03:00`) / 1000);

  if (CRYPTO.has(symbol)) {
    const data = await mercadoBitcoin(`/candles?symbol=${symbol}-BRL&resolution=1d&to=${endOfDay}&countback=1`);
    return Number(data?.c?.at(-1)) || null;
  }

  const data = await brapi(`/quote/${wholeLot(symbol)}?range=${historyRange(date)}&interval=1d`);
  const candles: { date: number; close: number | null }[] = data?.results?.[0]?.historicalDataPrice ?? [];
  const previous = candles.filter((candle) => candle.close != null && candle.date <= endOfDay).sort((a, b) => b.date - a.date)[0];
  // Mais de 10 dias de distância significa que a série não cobre a data pedida.
  if (!previous || endOfDay - previous.date > 10 * 86_400) return null;
  return previous.close;
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url, "http://localhost").searchParams;

  try {
    if (!(await isAuthenticated(request))) return fail(401, "Sessão inválida. Entre novamente.");

    switch (params.get("action")) {
      case "search": {
        const query = (params.get("q") ?? "").trim().toUpperCase();
        if (!SYMBOL.test(query)) return json({ results: [] });
        return json({ results: await search(query) });
      }
      case "quote": {
        const symbols = [...new Set((params.get("symbols") ?? "").toUpperCase().split(",").map((s) => s.trim()))]
          .filter((symbol) => SYMBOL.test(symbol))
          .slice(0, MAX_SYMBOLS);
        if (symbols.length === 0) return fail(400, "Informe ao menos um ativo válido.");
        return json(await quotes(symbols));
      }
      case "history": {
        const symbol = (params.get("symbol") ?? "").trim().toUpperCase();
        const date = params.get("date") ?? "";
        if (!SYMBOL.test(symbol) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
          return fail(400, "Ativo ou data inválidos.");
        }
        return json({ price: await history(symbol, date) });
      }
      default:
        return fail(400, "Ação desconhecida.");
    }
  } catch (error) {
    if (error instanceof ProviderError) return fail(502, error.message);
    console.error("Falha em /api/market:", error);
    return fail(502, "Serviço de cotações indisponível no momento.");
  }
}
