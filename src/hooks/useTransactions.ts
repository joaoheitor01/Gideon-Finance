import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import type { Transaction, TransactionInput } from "@/lib/finance";
import * as service from "@/services/transactions";

export function useTransactions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["transactions", user?.id];

  const query = useQuery({
    queryKey,
    queryFn: () => service.listTransactions(user!.id),
    enabled: Boolean(user),
  });

  const setCache = (update: (current: Transaction[]) => Transaction[]) =>
    queryClient.setQueryData<Transaction[]>(queryKey, (current = []) => service.sortTransactions(update(current)));

  const onError = (error: Error) => {
    console.error(error);
    toast({ title: "Não foi possível salvar", description: "Verifique sua conexão e tente de novo.", variant: "destructive" });
  };

  const save = useMutation({
    mutationFn: ({ id, input }: { id?: number; input: TransactionInput }) =>
      id === undefined ? service.createTransaction(user!.id, input) : service.updateTransaction(id, input),
    onSuccess: (saved, { id }) => {
      setCache((current) => [saved, ...current.filter((t) => t.id !== saved.id)]);
      toast({ title: id === undefined ? "Transação adicionada" : "Transação atualizada" });
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: service.deleteTransaction,
    onSuccess: (_, id) => {
      setCache((current) => current.filter((t) => t.id !== id));
      toast({ title: "Transação excluída" });
    },
    onError,
  });

  return {
    transactions: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    saveTransaction: save.mutateAsync,
    deleteTransaction: remove.mutateAsync,
  };
}
