alter table public.subjects
  add column if not exists name_hash text,
  add column if not exists name_enc text;

comment on column public.subjects.name_hash is
  'HMAC of the normalised printed name, keyed by a pepper the database never '
  'holds. Used to suggest matches. Never used to merge two people automatically.';

comment on column public.subjects.name_enc is
  'The printed name, encrypted with a key the database never holds. A dump of '
  'this table yields no readable names.';

create index if not exists subjects_name_hash_idx
  on public.subjects (name_hash)
  where name_hash is not null;

drop function if exists public.create_subject_with_access(text, public.subject_relationship, date);
drop function if exists public.create_subject_with_access(text, public.subject_relationship);

create or replace function public.create_subject_with_access(
  p_name_hash text,
  p_name_enc text,
  p_relationship public.subject_relationship,
  p_date_of_birth date default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_subject uuid;
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if coalesce(btrim(p_name_hash), '') = '' or coalesce(btrim(p_name_enc), '') = '' then
    raise exception 'name is required' using errcode = '22023';
  end if;

  if p_date_of_birth is not null
     and (p_date_of_birth > current_date
          or p_date_of_birth < current_date - interval '130 years') then
    raise exception 'date of birth is out of range' using errcode = '22023';
  end if;

  insert into public.profiles (id, email, display_name, avatar_seed)
  select u.id, u.email, public.default_display_name(u.email), u.email
  from auth.users u
  where u.id = v_actor
  on conflict (id) do nothing;

  insert into public.subjects (name_hash, name_enc, date_of_birth, created_by)
  values (btrim(p_name_hash), btrim(p_name_enc), p_date_of_birth, v_actor)
  returning id into v_subject;

  insert into public.subject_access (subject_id, profile_id, relationship, role)
  values (v_subject, v_actor, p_relationship, 'owner');

  return v_subject;
end;
$$;

revoke all on function public.create_subject_with_access(text, text, public.subject_relationship, date) from public;
grant execute on function public.create_subject_with_access(text, text, public.subject_relationship, date) to authenticated;
