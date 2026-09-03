
create table public.document_extractions (
  document_id uuid primary key references public.documents (id) on delete cascade,
  engine_version text not null,
  input_class public.input_class,

  page_count integer,
  pages_with_text integer not null default 0,
  coverage numeric(5, 4) not null default 0 check (coverage >= 0 and coverage <= 1),

  parsers_agree boolean not null default false,
  page_count_by_parser jsonb not null default '{}'::jsonb,
  disagreements jsonb not null default '[]'::jsonb,

  values_admitted integer not null default 0,
  values_refused integer not null default 0,

  failure text,
  extracted_at timestamptz not null default now()
);

comment on table public.document_extractions is
  'What the engine saw, and what it could not. Coverage is reported rather than '
  'assumed, because a summary built from a partly read folder is the omission '
  'failure this product exists to avoid.';

comment on column public.document_extractions.disagreements is
  'Where the two parsers described the page differently. Empty is the good case.';

create table public.extracted_values (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,

  analyte_verbatim text not null,
  value_verbatim text not null,
  unit_verbatim text not null default '',
  range_verbatim text not null default '',

  page_index integer not null check (page_index >= 0),
  anchor_x numeric(9, 8) not null check (anchor_x >= 0 and anchor_x <= 1),
  anchor_y numeric(9, 8) not null check (anchor_y >= 0 and anchor_y <= 1),
  anchor_w numeric(9, 8) not null check (anchor_w > 0 and anchor_w <= 1),
  anchor_h numeric(9, 8) not null check (anchor_h > 0 and anchor_h <= 1),
  token_ids text[] not null check (cardinality(token_ids) > 0),

  engine_version text not null,
  created_at timestamptz not null default now()
);

comment on table public.extracted_values is
  'Every value carries the region it was read from. A value whose characters '
  'were not found among detected ink never reaches this table.';

create index extracted_values_document_idx
  on public.extracted_values (document_id, page_index);

alter table public.document_extractions enable row level security;
alter table public.extracted_values enable row level security;

create policy document_extractions_select on public.document_extractions
  for select using (
    exists (
      select 1
      from public.documents d
      where d.id = document_id and public.has_subject_access(d.subject_id)
    )
  );

create policy extracted_values_select on public.extracted_values
  for select using (
    exists (
      select 1
      from public.documents d
      where d.id = document_id and public.has_subject_access(d.subject_id)
    )
  );

revoke insert, update, delete on public.document_extractions from anon, authenticated;
revoke insert, update, delete on public.extracted_values from anon, authenticated;

create or replace function public.record_extraction(
  p_document_id uuid,
  p_engine_version text,
  p_input_class public.input_class,
  p_page_count integer,
  p_pages_with_text integer,
  p_coverage numeric,
  p_parsers_agree boolean,
  p_page_count_by_parser jsonb,
  p_disagreements jsonb,
  p_values jsonb
)
returns table (admitted integer, status public.document_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
  written integer := 0;
  next_status public.document_status;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  delete from public.extracted_values where document_id = p_document_id;

  insert into public.extracted_values (
    document_id, analyte_verbatim, value_verbatim, unit_verbatim, range_verbatim,
    page_index, anchor_x, anchor_y, anchor_w, anchor_h, token_ids, engine_version
  )
  select
    p_document_id,
    v ->> 'analyteVerbatim',
    v ->> 'valueVerbatim',
    coalesce(v ->> 'unitVerbatim', ''),
    coalesce(v ->> 'rangeVerbatim', ''),
    (v -> 'anchor' ->> 'pageIndex')::integer,
    (v -> 'anchor' -> 'box' ->> 'x')::numeric,
    (v -> 'anchor' -> 'box' ->> 'y')::numeric,
    (v -> 'anchor' -> 'box' ->> 'w')::numeric,
    (v -> 'anchor' -> 'box' ->> 'h')::numeric,
    array(select jsonb_array_elements_text(v -> 'anchor' -> 'tokenIds')),
    p_engine_version
  from jsonb_array_elements(p_values) as v;

  get diagnostics written = row_count;

  next_status := case when written > 0 then 'filed'::public.document_status
                      else 'needs_review'::public.document_status end;

  insert into public.document_extractions (
    document_id, engine_version, input_class, page_count, pages_with_text,
    coverage, parsers_agree, page_count_by_parser, disagreements,
    values_admitted, values_refused, failure, extracted_at
  )
  values (
    p_document_id, p_engine_version, p_input_class, p_page_count, p_pages_with_text,
    p_coverage, p_parsers_agree, p_page_count_by_parser, p_disagreements,
    written, 0, null, now()
  )
  on conflict (document_id) do update set
    engine_version = excluded.engine_version,
    input_class = excluded.input_class,
    page_count = excluded.page_count,
    pages_with_text = excluded.pages_with_text,
    coverage = excluded.coverage,
    parsers_agree = excluded.parsers_agree,
    page_count_by_parser = excluded.page_count_by_parser,
    disagreements = excluded.disagreements,
    values_admitted = excluded.values_admitted,
    failure = null,
    extracted_at = now();

  update public.documents
  set status = next_status,
      input_class = coalesce(p_input_class, input_class)
  where id = p_document_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.extracted', p_document_id);

  return query select written, next_status;
end;
$$;

create or replace function public.record_extraction_failure(
  p_document_id uuid,
  p_engine_version text,
  p_failure text
)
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

  insert into public.document_extractions (document_id, engine_version, failure)
  values (p_document_id, p_engine_version, p_failure)
  on conflict (document_id) do update set
    engine_version = excluded.engine_version,
    failure = excluded.failure,
    extracted_at = now();

  update public.documents set status = 'needs_review' where id = p_document_id;
end;
$$;
