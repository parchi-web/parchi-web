create type public.document_kind as enum (
  'lab_report', 'prescription', 'bill', 'pharmacy_bill', 'unsure'
);

create type public.read_quality as enum ('clear', 'check', 'unread');

alter table public.documents
  add column kind public.document_kind,
  add column kind_cues text[] not null default '{}',
  add column facility_verbatim text not null default '',
  add column doctor_verbatim text not null default '';

comment on column public.documents.kind_cues is
  'The printed words the type was told from. A tag with no cues is a guess, and '
  'the engine says unsure instead of guessing.';

alter table public.document_extractions
  add column quality public.read_quality,
  add column quality_reasons jsonb not null default '[]'::jsonb;

comment on column public.document_extractions.quality is
  'How far this read can be trusted, graded from what the engine saw. A photo '
  'read by one detector is never clear.';

drop function if exists public.record_extraction(
  uuid, text, public.input_class, integer, integer, numeric, boolean, jsonb, jsonb, jsonb,
  date, jsonb, jsonb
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
  p_unread jsonb default '[]'::jsonb,
  p_refused integer default 0,
  p_kind public.document_kind default 'unsure',
  p_kind_cues jsonb default '[]'::jsonb,
  p_facility text default '',
  p_doctor text default '',
  p_quality public.read_quality default 'check',
  p_quality_reasons jsonb default '[]'::jsonb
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

  next_status := case
    when written > 0 then 'filed'::public.document_status
    when p_kind in ('prescription', 'bill', 'pharmacy_bill') and p_quality <> 'unread'
      then 'filed'::public.document_status
    else 'needs_review'::public.document_status
  end;

  insert into public.document_extractions (
    document_id, engine_version, input_class, page_count, pages_with_text,
    coverage, parsers_agree, page_count_by_parser, disagreements,
    values_admitted, values_refused, lines_unread, failure, extracted_at,
    quality, quality_reasons
  )
  values (
    p_document_id, p_engine_version, p_input_class, p_page_count, p_pages_with_text,
    p_coverage, p_parsers_agree, p_page_count_by_parser, p_disagreements,
    written, p_refused, missed, null, now(),
    p_quality, p_quality_reasons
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
    values_refused = excluded.values_refused,
    lines_unread = excluded.lines_unread,
    failure = null,
    extracted_at = now(),
    quality = excluded.quality,
    quality_reasons = excluded.quality_reasons;

  update public.documents
  set status = next_status,
      input_class = coalesce(p_input_class, input_class),
      observed_on = p_observed_on,
      date_is_ambiguous = date_ambiguous,
      kind = p_kind,
      kind_cues = array(select jsonb_array_elements_text(p_kind_cues)),
      facility_verbatim = coalesce(p_facility, ''),
      doctor_verbatim = coalesce(p_doctor, '')
  where id = p_document_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.extracted', p_document_id);

  return query select written, next_status;
end;
$$;
