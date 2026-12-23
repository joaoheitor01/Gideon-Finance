import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { TickerInput } from "@/components/investments/TickerInput";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency, parseDecimal, todayISO } from "@/lib/formatters";
import { hasMarketPrice, INVESTMENT_TYPES, type Investment, type InvestmentInput } from "@/services/investments";
import { getHistoricalPrice, getQuotes } from "@/services/market";

const positive = (message: string) => z.string().refine((value) => parseDecimal(value) > 0, message);

const schema = z.object({
  name: z.string().trim().min(2, "Informe o ativo").max(60, "Use até 60 caracteres"),
  type: z.string(),
  quantity: positive("Informe a quantidade"),
  purchase_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data")
    .refine((date) => date <= todayISO(), "A data não pode ser futura"),
  purchase_price: positive("Informe o preço pago"),
  current_price: z.string().refine((value) => !value.trim() || parseDecimal(value) > 0, "Preço inválido"),
});

type FormValues = z.infer<typeof schema>;

const toInput = (value: number | null) => (value == null ? "" : String(value).replace(".", ","));

interface InvestmentDialogProps {
  open: boolean;
  /** Preenchido ao editar. */
  investment: Investment | null;
  onOpenChange: (open: boolean) => void;
  onSave: (input: InvestmentInput) => Promise<unknown>;
}

function InvestmentForm({ investment, onOpenChange, onSave }: Omit<InvestmentDialogProps, "open">) {
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [priceHint, setPriceHint] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: investment?.name ?? "",
      type: investment?.type ?? "acao",
      quantity: toInput(investment?.quantity ?? null),
      purchase_date: investment?.purchase_date ?? todayISO(),
      purchase_price: toInput(investment?.purchase_price ?? null),
      current_price: toInput(investment?.current_price ?? null),
    },
  });
  const { isSubmitting } = form.formState;
  const [quantity, purchasePrice, type] = form.watch(["quantity", "purchase_price", "type"]);
  const invested = parseDecimal(quantity) * parseDecimal(purchasePrice);

  /** Preenche os preços com dados de mercado, sem sobrescrever o que foi digitado. */
  const fillPrices = async () => {
    const { name, purchase_date, type } = form.getValues();
    const symbol = name.trim().toUpperCase();
    if (!hasMarketPrice(type) || symbol.length < 2) return;

    setLoadingPrice(true);
    setPriceHint(null);
    try {
      const { prices, reason } = await getQuotes([symbol]);
      const current = prices[symbol];
      if (current === undefined) {
        setPriceHint(reason ?? "Cotação não encontrada. Preencha os preços manualmente.");
        return;
      }
      if (form.getValues("name").trim().toUpperCase() !== symbol) return;
      if (!form.getFieldState("current_price").isDirty) form.resetField("current_price", { defaultValue: toInput(current) });

      if (form.getFieldState("purchase_price").isDirty || investment) return;
      const paid = purchase_date === todayISO() ? current : await getHistoricalPrice(symbol, purchase_date).catch(() => null);
      form.resetField("purchase_price", { defaultValue: toInput(paid) });
      if (paid === null) setPriceHint("Não há preço disponível para essa data. Informe quanto você pagou.");
    } catch (error) {
      setPriceHint(error instanceof Error ? error.message : "Cotação indisponível. Preencha os preços manualmente.");
    } finally {
      setLoadingPrice(false);
    }
  };

  const submit = form.handleSubmit(async (values) => {
    const purchase_price = parseDecimal(values.purchase_price);
    try {
      await onSave({
        name: values.name,
        type: values.type,
        quantity: parseDecimal(values.quantity),
        purchase_date: values.purchase_date,
        purchase_price,
        current_price: values.current_price.trim() ? parseDecimal(values.current_price) : purchase_price,
      });
      onOpenChange(false);
    } catch {
      // O hook já avisou do erro; o formulário continua aberto com os dados.
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel>Tipo</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(INVESTMENT_TYPES).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="col-span-2">
                <FormLabel htmlFor="investment-name">Ativo</FormLabel>
                <TickerInput
                  id="investment-name"
                  value={field.value}
                  searchable={hasMarketPrice(type)}
                  onChange={field.onChange}
                  onSelect={(result) => {
                    field.onChange(result.ticker);
                    // A busca não separa ETF de FII; mantém ETF se a pessoa já escolheu.
                    if (!(type === "etf" && result.type === "fii")) form.setValue("type", result.type);
                    void fillPrices();
                  }}
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="quantity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quantidade</FormLabel>
                <FormControl>
                  <Input {...field} inputMode="decimal" placeholder="0" autoComplete="off" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="purchase_date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Data da compra</FormLabel>
                <FormControl>
                  <Input
                    type="date"
                    max={todayISO()}
                    {...field}
                    onBlur={() => {
                      field.onBlur();
                      if (!investment) void fillPrices();
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="purchase_price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Preço pago (R$)</FormLabel>
                <FormControl>
                  <Input {...field} inputMode="decimal" placeholder="0,00" autoComplete="off" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="current_price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Preço atual (R$)</FormLabel>
                <FormControl>
                  <Input {...field} inputMode="decimal" placeholder="Igual ao pago" autoComplete="off" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {(loadingPrice || priceHint) && (
          <FormDescription className="flex items-center gap-2" role="status">
            {loadingPrice && <Loader2 className="h-4 w-4 animate-spin" />}
            {loadingPrice ? "Buscando cotação" : priceHint}
          </FormDescription>
        )}
        {invested > 0 && (
          <p className="text-sm text-muted-foreground">
            Total investido: <strong className="font-medium text-foreground">{formatCurrency(invested)}</strong>
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {investment ? "Salvar alterações" : "Adicionar"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function InvestmentDialog({ open, ...props }: InvestmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.investment ? "Editar investimento" : "Novo investimento"}</DialogTitle>
          <DialogDescription className="sr-only">Informe o ativo, a quantidade, a data e os preços.</DialogDescription>
        </DialogHeader>
        <InvestmentForm key={props.investment?.id ?? "new"} {...props} />
      </DialogContent>
    </Dialog>
  );
}
