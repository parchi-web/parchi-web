alter table public.profiles
  add column if not exists onboarded_at timestamptz;

comment on column public.profiles.onboarded_at is
  'Set once the account holder finishes onboarding. Completion is recorded '
  'explicitly rather than inferred from whichever fields happen to be filled.';

update public.profiles p
set onboarded_at = now()
where p.onboarded_at is null
  and exists (
    select 1
    from public.subject_access sa
    where sa.profile_id = p.id and sa.revoked_at is null
  );

create or replace function public.complete_onboarding(p_display_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if coalesce(btrim(p_display_name), '') = '' then
    raise exception 'display name is required' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.subject_access sa
    where sa.profile_id = v_actor and sa.revoked_at is null
  ) then
    raise exception 'add a person before finishing setup' using errcode = '22023';
  end if;

  update public.profiles
  set display_name = btrim(p_display_name),
      onboarded_at = coalesce(onboarded_at, now())
  where id = v_actor;
end;
$$;

revoke all on function public.complete_onboarding(text) from public;
grant execute on function public.complete_onboarding(text) to authenticated;
