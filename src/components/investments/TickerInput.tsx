import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/formatters";
import { INVESTMENT_TYPES } from "@/services/investments";
import { searchTickers, type TickerResult } from "@/services/market";

const DEBOUNCE_MS = 350;

interface TickerInputProps {
  id: string;
  value: string;
  /** Desligado para renda fixa e outros, em que o nome é livre. */
  searchable: boolean;
  onChange: (value: string) => void;
  onSelect: (result: TickerResult) => void;
}

export function TickerInput({ id, value, searchable, onChange, onSelect }: TickerInputProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TickerResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchable || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        setResults(await searchTickers(query.trim(), controller.signal));
      } catch {
        // A busca é só uma ajuda: sem ela, a pessoa digita o código à mão.
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoading(false);
    };
  }, [query, searchable]);

  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setResults([])}>
      <Input
        id={id}
        value={value}
        autoComplete="off"
        placeholder={searchable ? "Ex.: PETR4, MXRF11, BTC" : "Ex.: Tesouro Selic 2029"}
        onChange={(e) => {
          const next = searchable ? e.target.value.toUpperCase() : e.target.value;
          onChange(next);
          setQuery(next);
        }}
      />
      {loading && <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />}
      {results.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-lg">
          {results.map((result) => (
            <li key={result.ticker}>
              <button
                type="button"
                className="flex w-full items-baseline gap-3 rounded px-3 py-2 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                  onSelect(result);
                }}
              >
                <span className="font-medium">{result.ticker}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{result.name}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {result.price ? formatCurrency(result.price) : INVESTMENT_TYPES[result.type]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
