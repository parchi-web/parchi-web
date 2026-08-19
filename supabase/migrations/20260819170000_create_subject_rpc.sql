create or replace function public.create_subject_with_access(
  p_full_name text,
  p_relationship public.subject_relationship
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

  if coalesce(btrim(p_full_name), '') = '' then
    raise exception 'name is required' using errcode = '22023';
  end if;

  insert into public.profiles (id, email, display_name, avatar_seed)
  select u.id, u.email, public.default_display_name(u.email), u.email
  from auth.users u
  where u.id = v_actor
  on conflict (id) do nothing;

  insert into public.subjects (full_name, created_by)
  values (btrim(p_full_name), v_actor)
  returning id into v_subject;

  insert into public.subject_access (subject_id, profile_id, relationship, role)
  values (v_subject, v_actor, p_relationship, 'owner');

  return v_subject;
end;
$$;

revoke all on function public.create_subject_with_access(text, public.subject_relationship) from public;
grant execute on function public.create_subject_with_access(text, public.subject_relationship) to authenticated;
