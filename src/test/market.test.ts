// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../api/market";

const fetchMock = vi.fn();
const call = (query: string, token = "jwt") =>
  GET(new Request(`https://app.test/api/market?${query}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }));
const respond = (routes: Record<string, unknown>) =>
  fetchMock.mockImplementation(async (url: string) => {
    const key = Object.keys(routes).find((part) => url.includes(part));
    if (!key) return new Response("{}", { status: 404 });
    const value = routes[key];
    return typeof value === "number" ? new Response("{}", { status: value }) : Response.json(value);
  });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VITE_SUPABASE_URL", "https://db.test");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "public");
  vi.stubEnv("BRAPI_TOKEN", "segredo");
});

describe("/api/market", () => {
  it("recusa quem não está logado, sem consultar cotações", async () => {
    respond({ "/auth/v1/user": 401 });
    expect((await call("action=quote&symbols=PETR4")).status).toBe(401);
    expect((await call("action=quote&symbols=PETR4", "")).status).toBe(401);
    expect(fetchMock.mock.calls.every(([url]) => url.includes("/auth/v1/user"))).toBe(true);
  });

  it("junta ações e cripto e informa o que faltou", async () => {
    respond({
      "/auth/v1/user": {},
      "/quote/PETR4": { results: [{ regularMarketPrice: 38.5 }] },
      "symbols=BTC-BRL": [{ pair: "BTC-BRL", last: "500000.10" }],
    });
    const body = await (await call("action=quote&symbols=petr4,BTC,XXXX3")).json();
    expect(body).toMatchObject({ prices: { PETR4: 38.5, BTC: 500000.1 }, missing: ["XXXX3"] });
  });

  it("usa o papel principal para códigos do fracionário", async () => {
    respond({ "/auth/v1/user": {}, "/quote/SBFG3": { results: [{ regularMarketPrice: 13 }] } });
    expect((await (await call("action=quote&symbols=SBFG3F")).json()).prices).toEqual({ SBFG3F: 13 });
    expect(fetchMock.mock.calls.at(-1)?.[0]).toMatch(/\/quote\/SBFG3$/);
  });

  it("não expõe o token na resposta nem na URL", async () => {
    respond({ "/auth/v1/user": {}, "/quote/PETR4": 401 });
    const text = await (await call("action=quote&symbols=PETR4")).text();
    expect(text).toContain("inválida ou foi desativada");
    expect(text).not.toContain("segredo");
    expect(fetchMock.mock.calls.some(([url]) => url.includes("segredo"))).toBe(false);
  });

  it("usa o último pregão antes da data pedida", async () => {
    const at = (iso: string) => Date.parse(iso) / 1000;
    respond({
      "/auth/v1/user": {},
      "/quote/PETR4": {
        results: [{ historicalDataPrice: [
          { date: at("2026-01-09T13:00:00Z"), close: 30 },
          { date: at("2026-01-12T13:00:00Z"), close: 31 },
        ] }],
      },
    });
    expect(await (await call("action=history&symbol=PETR4&date=2026-01-11")).json()).toEqual({ price: 30 });
    expect(await (await call("action=history&symbol=PETR4&date=2025-06-01")).json()).toEqual({ price: null });
  });

  it("rejeita entradas inválidas", async () => {
    respond({ "/auth/v1/user": {} });
    expect((await call("action=quote&symbols=../x")).status).toBe(400);
    expect((await call("action=history&symbol=PETR4&date=ontem")).status).toBe(400);
    expect((await call("action=outra")).status).toBe(400);
  });
});
