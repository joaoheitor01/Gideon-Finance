-- Faltava a política de UPDATE: editar uma transação não alterava nenhuma linha.
create policy "Users can update own transactions" on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists idx_transactions_user_date on public.transactions (user_id, date desc);
