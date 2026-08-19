create or replace function public.default_display_name(addr text)
returns text
language sql
immutable
as $$
  select nullif(split_part(coalesce(addr, ''), '@', 1), '');
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_seed)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      public.default_display_name(new.email)
    ),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email,
        display_name = coalesce(public.profiles.display_name, excluded.display_name);
  return new;
end;
$$;

update public.profiles
set display_name = public.default_display_name(email)
where display_name is null or display_name = '';

insert into public.profiles (id, email, display_name, avatar_seed)
select u.id, u.email, public.default_display_name(u.email), u.email
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null and u.email is not null;
