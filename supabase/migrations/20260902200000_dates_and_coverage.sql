
alter table public.documents
  add column observed_on date,
  add column date_is_ambiguous boolean not null default false;

comment on column public.documents.observed_on is
  'The date the document states it is about, read from the page and anchored. '
  'Null when the page states none, and null stays null: a document filed under '
  'today because nothing better was found would place a record in a month no '
  'paper supports.';

comment on column public.documents.date_is_ambiguous is
  'True when the printed date could be read day first or month first and the '
  'numbers do not settle it. Day first was assumed. The reader is told.';

create index documents_observed_idx
  on public.documents (subject_id, observed_on desc nulls last);

create table public.document_dates (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,

  text_verbatim text not null,
  label_verbatim text not null default '',
  on_date date not null,
  ambiguous boolean not null default false,

  page_index integer not null check (page_index >= 0),
  anchor_x numeric(9, 8) not null check (anchor_x >= 0 and anchor_x <= 1),
  anchor_y numeric(9, 8) not null check (anchor_y >= 0 and anchor_y <= 1),
  anchor_w numeric(9, 8) not null check (anchor_w > 0 and anchor_w <= 1),
  anchor_h numeric(9, 8) not null check (anchor_h > 0 and anchor_h <= 1),
  token_ids text[] not null check (cardinality(token_ids) > 0),

  engine_version text not null,
  created_at timestamptz not null default now()
);

comment on table public.document_dates is
  'Every date printed on a document, anchored like every other reading. Kept '
  'in full rather than only the chosen one, so which date dates a document can '
  'be revisited without re-reading the paper.';

create index document_dates_document_idx on public.document_dates (document_id, on_date);

alter table public.document_dates enable row level security;

create policy document_dates_select on public.document_dates
  for select using (
    exists (
      select 1
      from public.documents d
      where d.id = document_id and public.has_subject_access(d.subject_id)
    )
  );

revoke insert, update, delete on public.document_dates from anon, authenticated;

drop function if exists public.record_extraction(
  uuid, text, public.input_class, integer, integer, numeric, boolean, jsonb, jsonb, jsonb
);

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
  p_values jsonb,
  p_observed_on date default null,
  p_dates jsonb default '[]'::jsonb
)
returns table (admitted integer, status public.document_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
  written integer := 0;
  date_ambiguous boolean := false;
  next_status public.document_status;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  delete from public.extracted_values where document_id = p_document_id;
  delete from public.document_dates where document_id = p_document_id;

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

  insert into public.document_dates (
    document_id, text_verbatim, label_verbatim, on_date, ambiguous,
    page_index, anchor_x, anchor_y, anchor_w, anchor_h, token_ids, engine_version
  )
  select
    p_document_id,
    d ->> 'textVerbatim',
    coalesce(d ->> 'labelVerbatim', ''),
    (d ->> 'on')::date,
    coalesce((d ->> 'ambiguous')::boolean, false),
    (d -> 'anchor' ->> 'pageIndex')::integer,
    (d -> 'anchor' -> 'box' ->> 'x')::numeric,
    (d -> 'anchor' -> 'box' ->> 'y')::numeric,
    (d -> 'anchor' -> 'box' ->> 'w')::numeric,
    (d -> 'anchor' -> 'box' ->> 'h')::numeric,
    array(select jsonb_array_elements_text(d -> 'anchor' -> 'tokenIds')),
    p_engine_version
  from jsonb_array_elements(p_dates) as d;

  select coalesce(bool_or(dd.ambiguous), false) into date_ambiguous
  from public.document_dates dd
  where dd.document_id = p_document_id and dd.on_date = p_observed_on;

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
      input_class = coalesce(p_input_class, input_class),
      observed_on = p_observed_on,
      date_is_ambiguous = date_ambiguous
  where id = p_document_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.extracted', p_document_id);

  return query select written, next_status;
end;
$$;

create or replace function public.subject_coverage(p_subject_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  holdings jsonb;
  window_start date;
  window_end date;
  gaps jsonb;
  unread jsonb;
  analytes jsonb;
begin
  if not public.has_subject_access(p_subject_id) then
    raise exception 'no access to this person' using errcode = '42501';
  end if;

  select
    jsonb_build_object(
      'documents', count(*),
      'dated', count(*) filter (where d.observed_on is not null),
      'undated', count(*) filter (where d.observed_on is null),
      'ambiguous', count(*) filter (where d.date_is_ambiguous),
      'pages', coalesce(sum(d.page_count), 0)
    ),
    min(d.observed_on),
    max(d.observed_on)
  into holdings, window_start, window_end
  from public.documents d
  where d.subject_id = p_subject_id and d.admitted_at is not null;

  with months as (
    select generate_series(
      date_trunc('month', window_start),
      date_trunc('month', window_end),
      interval '1 month'
    )::date as month
  ),
  filled as (
    select
      m.month,
      exists (
        select 1
        from public.documents d
        where d.subject_id = p_subject_id
          and d.admitted_at is not null
          and date_trunc('month', d.observed_on)::date = m.month
      ) as present
    from months m
  ),
  runs as (
    select
      month,
      present,
      sum(case when present then 1 else 0 end) over (order by month) as run
    from filled
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object('from', starts, 'to', ends, 'months', span)
      order by starts
    ),
    '[]'::jsonb
  )
  into gaps
  from (
    select min(month) as starts, max(month) as ends, count(*) as span
    from runs
    where not present
    group by run
  ) as collapsed;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'documentId', d.id,
        'inputClass', d.input_class,
        'status', d.status,
        'observedOn', d.observed_on,
        'pages', d.page_count,
        'pagesWithText', coalesce(e.pages_with_text, 0),
        'valuesAnchored', coalesce(e.values_admitted, 0)
      )
      order by d.created_at desc
    ),
    '[]'::jsonb
  )
  into unread
  from public.documents d
  left join public.document_extractions e on e.document_id = d.id
  where d.subject_id = p_subject_id
    and d.admitted_at is not null
    and (
      d.status in ('needs_review', 'failed')
      or e.document_id is null
      or coalesce(e.pages_with_text, 0) < coalesce(d.page_count, 0)
    );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'analyte', analyte,
        'readings', readings,
        'firstSeen', first_seen,
        'lastSeen', last_seen
      )
      order by readings desc, analyte
    ),
    '[]'::jsonb
  )
  into analytes
  from (
    select
      v.analyte_verbatim as analyte,
      count(*) as readings,
      min(d.observed_on) as first_seen,
      max(d.observed_on) as last_seen
    from public.extracted_values v
    join public.documents d on d.id = v.document_id
    where d.subject_id = p_subject_id
    group by v.analyte_verbatim
  ) as inventory;

  return jsonb_build_object(
    'subjectId', p_subject_id,
    'held', holdings,
    'from', window_start,
    'to', window_end,
    'gaps', gaps,
    'unread', unread,
    'analytes', analytes,
    'computedAt', now()
  );
end;
$$;

comment on function public.subject_coverage(uuid) is
  'What Parchi holds for one person and what it does not. The output is always '
  '"the documents I hold", never "your medical history". Those are different '
  'claims and only one of them is true.';
