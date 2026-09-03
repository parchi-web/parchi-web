create or replace function public.summary_value_budget()
returns integer
language sql
immutable
as $$
  select 60;
$$;
