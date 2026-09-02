-- Document intake: private storage, a page ledger, and admission.
--
-- The page budget is spent at admission, which is the last point before a
-- document is dispatched to extraction. Uploading costs nothing; being read
-- costs pages. That ordering is what build-plan amendment 5 asks for.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'records',
  'records',
  false,
  26214400,
  array[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic'
  ]
)
on conflict (id) do nothing;

-- Object keys are '<subject_id>/<document_id>'. A filename is never part of the
-- key, because filenames routinely carry a patient name and a diagnosis.
create or replace function public.subject_from_object_path(object_name text)
returns uuid
language plpgsql
immutable
as $$
declare
  head text := split_part(object_name, '/', 1);
begin
  if head !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
    return null;
  end if;
  return head::uuid;
end;
$$;

create policy records_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'records'
    and public.has_subject_access(public.subject_from_object_path(name))
  );

create policy records_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'records'
    and public.has_subject_access(public.subject_from_object_path(name))
  );

create policy records_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'records'
    and public.has_subject_access(public.subject_from_object_path(name))
  );

alter table public.documents
  add column admitted_at timestamptz,
  add column rejected_reason text;

comment on column public.documents.admitted_at is
  'Set when the page budget was successfully debited. Nothing is dispatched to '
  'extraction before this is non null.';

-- A ledger rather than a counter: usage stays auditable, and returning pages
-- when a document is deleted is a negative row instead of a mutation.
create table public.page_ledger (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  document_id uuid references public.documents (id) on delete set null,
  pages integer not null check (pages <> 0),
  reason text not null,
  occurred_at timestamptz not null default now()
);

comment on table public.page_ledger is
  'Append only. Positive rows spend the budget, negative rows return it.';

create index page_ledger_profile_idx
  on public.page_ledger (profile_id, occurred_at desc);

alter table public.page_ledger enable row level security;

create policy page_ledger_select on public.page_ledger
  for select using (profile_id = auth.uid());

revoke insert, update, delete on public.page_ledger from anon, authenticated;

create table public.page_allowance (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  pages_per_month integer not null default 200 check (pages_per_month > 0),
  pages_per_document integer not null default 50 check (pages_per_document > 0)
);

alter table public.page_allowance enable row level security;

create policy page_allowance_select on public.page_allowance
  for select using (profile_id = auth.uid());

revoke insert, update, delete on public.page_allowance from anon, authenticated;

create or replace function public.current_page_budget()
returns table (
  used integer,
  pages_per_month integer,
  pages_per_document integer,
  remaining integer,
  period_start timestamptz,
  period_end timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  with window_bounds as (
    select
      date_trunc('month', now()) as p_start,
      date_trunc('month', now()) + interval '1 month' as p_end
  ),
  allowance as (
    select
      coalesce(pa.pages_per_month, 200) as per_month,
      coalesce(pa.pages_per_document, 50) as per_document
    from window_bounds
    left join public.page_allowance pa on pa.profile_id = auth.uid()
  ),
  spent as (
    select coalesce(sum(pl.pages), 0)::integer as total
    from public.page_ledger pl, window_bounds w
    where pl.profile_id = auth.uid()
      and pl.occurred_at >= w.p_start
      and pl.occurred_at < w.p_end
  )
  select
    spent.total,
    allowance.per_month,
    allowance.per_document,
    greatest(allowance.per_month - spent.total, 0)::integer,
    window_bounds.p_start,
    window_bounds.p_end
  from spent, allowance, window_bounds;
$$;

-- Registers an upload before any bytes move, so the object key exists in one
-- place only and cannot be chosen by the client.
create or replace function public.register_document(
  p_subject_id uuid,
  p_filename_hash text,
  p_byte_size bigint,
  p_content_type text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  if not public.has_subject_access(p_subject_id) then
    raise exception 'no access to this subject' using errcode = '42501';
  end if;

  if p_content_type not in (
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'
  ) then
    raise exception 'unsupported file type' using errcode = '22023';
  end if;

  if p_byte_size <= 0 or p_byte_size > 26214400 then
    raise exception 'file must be between 1 byte and 25 MB' using errcode = '22023';
  end if;

  insert into public.documents (
    id, subject_id, uploaded_by, storage_path,
    original_filename_hash, byte_size, content_type, status
  )
  values (
    new_id, p_subject_id, auth.uid(), p_subject_id || '/' || new_id,
    p_filename_hash, p_byte_size, p_content_type, 'received'
  );

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (p_subject_id, auth.uid(), 'document.registered', new_id);

  return new_id;
end;
$$;

-- Spends the budget. Called once the bytes are in storage and the page count is
-- known. Refuses rather than truncating, because a partially read document is
-- the omission failure the product exists to avoid.
create or replace function public.admit_document(
  p_document_id uuid,
  p_page_count integer,
  p_input_class public.input_class
)
returns table (admitted boolean, reason text, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
  budget record;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  if doc.admitted_at is not null then
    select b.remaining into budget from public.current_page_budget() b;
    return query select true, null::text, budget.remaining;
    return;
  end if;

  if p_page_count is null or p_page_count < 1 then
    raise exception 'page count must be at least 1' using errcode = '22023';
  end if;

  select * into budget from public.current_page_budget();

  if p_page_count > budget.pages_per_document then
    update public.documents
    set status = 'failed',
        rejected_reason = format(
          'This document has %s pages. The limit is %s pages in one document.',
          p_page_count, budget.pages_per_document
        )
    where id = p_document_id;

    return query
      select false,
             format(
               'This document has %s pages. The limit is %s pages in one document.',
               p_page_count, budget.pages_per_document
             ),
             budget.remaining;
    return;
  end if;

  if p_page_count > budget.remaining then
    update public.documents
    set status = 'failed',
        rejected_reason = format(
          'This needs %s pages and %s are left this month.',
          p_page_count, budget.remaining
        )
    where id = p_document_id;

    return query
      select false,
             format(
               'This needs %s pages and %s are left this month.',
               p_page_count, budget.remaining
             ),
             budget.remaining;
    return;
  end if;

  insert into public.page_ledger (profile_id, document_id, pages, reason)
  values (auth.uid(), p_document_id, p_page_count, 'document.admitted');

  update public.documents
  set page_count = p_page_count,
      input_class = p_input_class,
      status = 'scanning',
      admitted_at = now(),
      rejected_reason = null
  where id = p_document_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.admitted', p_document_id);

  return query select true, null::text, (budget.remaining - p_page_count);
end;
$$;

-- Deleting a document returns its pages, so a mistaken upload does not cost the
-- month. The original bytes are removed by the caller in the same operation.
create or replace function public.discard_document(p_document_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  if doc.admitted_at is not null and doc.page_count is not null then
    insert into public.page_ledger (profile_id, document_id, pages, reason)
    values (doc.uploaded_by, p_document_id, -doc.page_count, 'document.discarded');
  end if;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.discarded', p_document_id);

  delete from public.documents where id = p_document_id;
end;
$$;
