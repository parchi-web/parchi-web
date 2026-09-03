create table public.unread_lines (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,

  text_verbatim text not null,

  page_index integer not null check (page_index >= 0),
  box_x numeric(9, 8) not null check (box_x >= 0 and box_x <= 1),
  box_y numeric(9, 8) not null check (box_y >= 0 and box_y <= 1),
  box_w numeric(9, 8) not null check (box_w > 0 and box_w <= 1),
  box_h numeric(9, 8) not null check (box_h > 0 and box_h <= 1),

  engine_version text not null,
  created_at timestamptz not null default now()
);

comment on table public.unread_lines is
  'Printed lines that produced no reading. Anchoring cannot defend against an '
  'absence, so the absence is stored instead.';

create index unread_lines_document_idx on public.unread_lines (document_id, page_index);

alter table public.unread_lines enable row level security;

create policy unread_lines_select on public.unread_lines
  for select using (
    exists (
      select 1
      from public.documents d
      where d.id = document_id and public.has_subject_access(d.subject_id)
    )
  );

revoke insert, update, delete on public.unread_lines from anon, authenticated;

alter table public.document_extractions
  add column lines_unread integer not null default 0;

drop function if exists public.record_extraction(
  uuid, text, public.input_class, integer, integer, numeric, boolean, jsonb, jsonb, jsonb,
  date, jsonb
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
  p_dates jsonb default '[]'::jsonb,
  p_unread jsonb default '[]'::jsonb
)
returns table (admitted integer, status public.document_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
  written integer := 0;
  missed integer := 0;
  date_ambiguous boolean := false;
  next_status public.document_status;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  delete from public.extracted_values where document_id = p_document_id;
  delete from public.document_dates where document_id = p_document_id;
  delete from public.unread_lines where document_id = p_document_id;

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

  insert into public.unread_lines (
    document_id, text_verbatim, page_index, box_x, box_y, box_w, box_h, engine_version
  )
  select
    p_document_id,
    u ->> 'text',
    (u ->> 'pageIndex')::integer,
    (u -> 'box' ->> 'x')::numeric,
    (u -> 'box' ->> 'y')::numeric,
    (u -> 'box' ->> 'w')::numeric,
    (u -> 'box' ->> 'h')::numeric,
    p_engine_version
  from jsonb_array_elements(p_unread) as u;

  get diagnostics missed = row_count;

  select coalesce(bool_or(dd.ambiguous), false) into date_ambiguous
  from public.document_dates dd
  where dd.document_id = p_document_id and dd.on_date = p_observed_on;

  next_status := case when written > 0 then 'filed'::public.document_status
                      else 'needs_review'::public.document_status end;

  insert into public.document_extractions (
    document_id, engine_version, input_class, page_count, pages_with_text,
    coverage, parsers_agree, page_count_by_parser, disagreements,
    values_admitted, values_refused, lines_unread, failure, extracted_at
  )
  values (
    p_document_id, p_engine_version, p_input_class, p_page_count, p_pages_with_text,
    p_coverage, p_parsers_agree, p_page_count_by_parser, p_disagreements,
    written, 0, missed, null, now()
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
    lines_unread = excluded.lines_unread,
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

create or replace function public.subject_summary(p_subject_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  coverage jsonb;
  held integer;
  readable integer;
  dated integer;
  events jsonb;
  events_total integer;
  latest jsonb;
  values_total integer;
  analytes_total integer;
  trends jsonb;
  missed integer;
  missed_lines jsonb;
begin
  if not public.has_subject_access(p_subject_id) then
    raise exception 'no access to this person' using errcode = '42501';
  end if;

  coverage := public.subject_coverage(p_subject_id);

  select
    count(*),
    count(*) filter (where exists (
      select 1 from public.extracted_values v where v.document_id = d.id
    )),
    count(*) filter (where d.observed_on is not null)
  into held, readable, dated
  from public.documents d
  where d.subject_id = p_subject_id and d.admitted_at is not null;

  if held = 0 then
    return jsonb_build_object(
      'generated', false,
      'reason', 'Nothing is filed yet, so there is nothing to summarise.',
      'coverage', coverage
    );
  end if;

  if dated = 0 then
    return jsonb_build_object(
      'generated', false,
      'reason',
        'No document states a date Parchi could read, so nothing can be placed '
        'in time. A summary with no dates on it is not one a doctor can use.',
      'coverage', coverage
    );
  end if;

  if readable::numeric / held < public.summary_floor() then
    return jsonb_build_object(
      'generated', false,
      'reason', format(
        'Only %s of %s documents could be read. Below %s%% a summary leaves out '
        'more than it states, and what it leaves out is the part that does harm.',
        readable, held, round(public.summary_floor() * 100)
      ),
      'coverage', coverage
    );
  end if;

  select count(*) into events_total
  from public.documents d
  where d.subject_id = p_subject_id
    and d.admitted_at is not null
    and d.observed_on is not null;

  select coalesce(jsonb_agg(event order by observed_on desc), '[]'::jsonb)
  into events
  from (
    select
      d.observed_on,
      jsonb_build_object(
        'documentId', d.id,
        'observedOn', d.observed_on,
        'ambiguousDate', d.date_is_ambiguous,
        'inputClass', d.input_class,
        'pages', d.page_count,
        'readings', (select count(*) from public.extracted_values v where v.document_id = d.id)
      ) as event
    from public.documents d
    where d.subject_id = p_subject_id
      and d.admitted_at is not null
      and d.observed_on is not null
    order by d.observed_on desc, d.created_at desc
    limit public.summary_event_budget()
  ) as chosen;

  select count(*), count(distinct v.analyte_verbatim)
  into values_total, analytes_total
  from public.extracted_values v
  join public.documents d on d.id = v.document_id
  where d.subject_id = p_subject_id;

  select coalesce(jsonb_agg(reading order by observed_on desc nulls last, analyte), '[]'::jsonb)
  into latest
  from (
    select distinct on (v.analyte_verbatim)
      v.analyte_verbatim as analyte,
      d.observed_on,
      jsonb_build_object(
        'valueId', v.id,
        'documentId', v.document_id,
        'analyte', v.analyte_verbatim,
        'value', v.value_verbatim,
        'unit', v.unit_verbatim,
        'range', v.range_verbatim,
        'observedOn', d.observed_on,
        'pageIndex', v.page_index
      ) as reading
    from public.extracted_values v
    join public.documents d on d.id = v.document_id
    where d.subject_id = p_subject_id
    order by v.analyte_verbatim, d.observed_on desc nulls last, v.created_at desc
    limit public.summary_value_budget()
  ) as newest;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'analyte', analyte,
      'readings', readings,
      'firstOn', first_on,
      'firstValue', first_value,
      'lastOn', last_on,
      'lastValue', last_value,
      'unit', unit
    ) order by analyte
  ), '[]'::jsonb)
  into trends
  from (
    select
      v.analyte_verbatim as analyte,
      count(distinct v.document_id) as readings,
      min(d.observed_on) as first_on,
      max(d.observed_on) as last_on,
      (array_agg(v.value_verbatim order by d.observed_on asc))[1] as first_value,
      (array_agg(v.value_verbatim order by d.observed_on desc))[1] as last_value,
      (array_agg(v.unit_verbatim order by d.observed_on desc))[1] as unit
    from public.extracted_values v
    join public.documents d on d.id = v.document_id
    where d.subject_id = p_subject_id and d.observed_on is not null
    group by v.analyte_verbatim
    having count(distinct v.document_id) >= 2
  ) as repeated;

  select count(*) into missed
  from public.unread_lines u
  join public.documents d on d.id = u.document_id
  where d.subject_id = p_subject_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'documentId', u.document_id,
      'observedOn', d.observed_on,
      'pageIndex', u.page_index,
      'text', u.text_verbatim
    ) order by d.observed_on desc nulls last, u.page_index
  ), '[]'::jsonb)
  into missed_lines
  from public.unread_lines u
  join public.documents d on d.id = u.document_id
  where d.subject_id = p_subject_id;

  return jsonb_build_object(
    'generated', true,
    'coverage', coverage,
    'rule',
      format(
        'The most recent reading of each value, newest first. %s of %s readings shown.',
        jsonb_array_length(latest), values_total
      ),
    'events', events,
    'eventsShown', jsonb_array_length(events),
    'eventsTotal', events_total,
    'values', latest,
    'valuesShown', jsonb_array_length(latest),
    'valuesTotal', values_total,
    'analytesTotal', analytes_total,
    'trends', trends,
    'unreadCount', missed,
    'unread', missed_lines,
    'compresses', events_total > 1 or values_total > jsonb_array_length(latest),
    'generatedAt', now()
  );
end;
$$;
