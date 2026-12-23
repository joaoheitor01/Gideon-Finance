-- O gatilho de cadastro gravava em colunas inexistentes, e todo cadastro novo falhava.
alter table public.profiles
  add column if not exists email text,
  add column if not exists name text,
  add column if not exists avatar_url text;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  insert into public.profiles (id, email, name, avatar_url, full_name, birth_date, gender, usage_type)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'Usuário'),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'full_name', 'Usuário'),
    nullif(new.raw_user_meta_data->>'birth_date', '')::date,
    new.raw_user_meta_data->>'gender',
    new.raw_user_meta_data->>'account_type'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
