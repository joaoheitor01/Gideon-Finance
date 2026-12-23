import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { getQuotes } from "@/services/market";
import * as service from "@/services/investments";
import type { Investment, InvestmentInput } from "@/services/investments";

export function useInvestments() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ["investments", user?.id];

  const query = useQuery({
    queryKey,
    queryFn: () => service.listInvestments(user!.id),
    enabled: Boolean(user),
  });

  const setCache = (update: (current: Investment[]) => Investment[]) =>
    queryClient.setQueryData<Investment[]>(queryKey, (current = []) => update(current));

  const onError = (error: Error) => {
    console.error(error);
    toast({ title: "Não foi possível salvar", description: "Verifique sua conexão e tente de novo.", variant: "destructive" });
  };

  const save = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: InvestmentInput }) =>
      id === undefined ? service.createInvestment(user!.id, input) : service.updateInvestment(id, input),
    onSuccess: (saved, { id }) => {
      setCache((current) => (id === undefined ? [saved, ...current] : current.map((i) => (i.id === id ? saved : i))));
      toast({ title: id === undefined ? "Investimento adicionado" : "Investimento atualizado" });
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: service.deleteInvestment,
    onSuccess: (_, id) => {
      setCache((current) => current.filter((i) => i.id !== id));
      toast({ title: "Investimento excluído" });
    },
    onError,
  });

  const refreshPrices = useMutation({
    mutationFn: async () => {
      const tradable = (query.data ?? []).filter((i) => service.hasMarketPrice(i.type));
      const symbolOf = (i: Investment) => i.name.trim().toUpperCase();
      const { prices, reason } = await getQuotes([...new Set(tradable.map(symbolOf))]);

      const priced = tradable.filter((i) => symbolOf(i) in prices);
      const updated = await Promise.all(
        priced
          .filter((i) => prices[symbolOf(i)] !== i.current_price)
          .map((i) => service.updateInvestment(i.id, { current_price: prices[symbolOf(i)] })),
      );
      return { updated, priced: priced.length, missing: tradable.filter((i) => !(symbolOf(i) in prices)).map(symbolOf), reason };
    },
    onSuccess: ({ updated, priced, missing, reason }) => {
      const byId = new Map(updated.map((i) => [i.id, i]));
      setCache((current) => current.map((i) => byId.get(i.id) ?? i));
      const missingText = missing.length > 0 ? `Sem cotação: ${[...new Set(missing)].join(", ")}. ${reason ?? ""}`.trim() : undefined;
      toast({
        title: priced > 0 ? "Cotações atualizadas" : "Nenhuma cotação encontrada",
        description: missingText,
        variant: priced > 0 ? "default" : "destructive",
      });
    },
    onError: (error: Error) => toast({ title: "Cotações não atualizadas", description: error.message, variant: "destructive" }),
  });

  return {
    investments: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    saveInvestment: save.mutateAsync,
    deleteInvestment: remove.mutateAsync,
    refreshPrices: refreshPrices.mutate,
    isRefreshing: refreshPrices.isPending,
  };
}
