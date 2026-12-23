import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { SegmentedControl } from "@/components/common/SegmentedControl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Transaction, TransactionInput } from "@/lib/finance";
import { formatDecimal, maskCurrencyInput, parseDecimal, todayISO } from "@/lib/formatters";

const NEW_CATEGORY = "__nova__";

const schema = z.object({
  type: z.enum(["entrada", "saida"]),
  amount: z.string().refine((value) => parseDecimal(value) > 0, "Informe um valor maior que zero"),
  description: z.string().trim().min(1, "Descreva a transação").max(120, "Use até 120 caracteres"),
  category: z.string().trim().min(1, "Informe a categoria").max(40, "Use até 40 caracteres"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data"),
});

type FormValues = z.infer<typeof schema>;

interface TransactionDialogProps {
  open: boolean;
  /** Preenchida ao editar. */
  transaction: Transaction | null;
  categories: string[];
  onOpenChange: (open: boolean) => void;
  onSave: (input: TransactionInput) => Promise<unknown>;
}

function TransactionForm({ transaction, categories, onOpenChange, onSave }: Omit<TransactionDialogProps, "open">) {
  const [creatingCategory, setCreatingCategory] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: transaction
      ? { ...transaction, amount: formatDecimal(transaction.amount) }
      : { type: "saida", amount: "", description: "", category: "Alimentação", date: todayISO() },
  });
  const { isSubmitting } = form.formState;

  const changeType = (type: FormValues["type"]) => {
    form.setValue("type", type);
    // Só troca a categoria sugerida; uma escolha da pessoa é mantida.
    if (!form.formState.dirtyFields.category && !transaction) {
      form.resetField("category", { defaultValue: type === "entrada" ? "Salário" : "Alimentação" });
    }
  };

  const submit = form.handleSubmit(async ({ amount, ...values }) => {
    try {
      await onSave({ ...values, amount: parseDecimal(amount) });
      onOpenChange(false);
    } catch {
      // O hook já avisou do erro; o formulário continua aberto com os dados.
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <SegmentedControl
          label="Tipo"
          value={form.watch("type")}
          onChange={changeType}
          options={[
            { value: "saida", label: "Saída" },
            { value: "entrada", label: "Entrada" },
          ]}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Valor (R$)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    inputMode="numeric"
                    placeholder="0,00"
                    autoFocus
                    autoComplete="off"
                    onChange={(e) => field.onChange(maskCurrencyInput(e.target.value))}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="date"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Data</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descrição</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Ex.: Supermercado" autoComplete="off" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{creatingCategory ? "Nova categoria" : "Categoria"}</FormLabel>
              {creatingCategory ? (
                <FormControl>
                  <Input {...field} placeholder="Ex.: Assinaturas" autoFocus autoComplete="off" />
                </FormControl>
              ) : (
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    if (value !== NEW_CATEGORY) return field.onChange(value);
                    setCreatingCategory(true);
                    field.onChange("");
                  }}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                    <SelectItem value={NEW_CATEGORY}>Criar categoria…</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {transaction ? "Salvar alterações" : "Adicionar"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function TransactionDialog({ open, ...props }: TransactionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.transaction ? "Editar transação" : "Nova transação"}</DialogTitle>
          <DialogDescription className="sr-only">Informe tipo, valor, data, descrição e categoria.</DialogDescription>
        </DialogHeader>
        <TransactionForm key={props.transaction?.id ?? "new"} {...props} />
      </DialogContent>
    </Dialog>
  );
}
