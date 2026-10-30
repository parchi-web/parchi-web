create type public.review_verdict as enum (
  'correct',
  'wrong_value',
  'wrong_label',
  'not_on_page',
  'missed'
);

create table public.value_reviews (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,

  verdict public.review_verdict not null,

  read_analyte text not null default '',
  read_value text not null default '',
  line_verbatim text not null default '',
  page_index integer not null check (page_index >= 0),

  corrected_field text not null default '',
  corrected_to text not null default '',

  engine_version text not null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),

  constraint value_reviews_names_its_subject check (
    case verdict
      when 'missed' then line_verbatim <> '' and read_analyte = ''
      else read_analyte <> ''
    end
  ),

  constraint value_reviews_faults_say_what_the_page_says check (
    case verdict
      when 'correct' then corrected_to = ''
      when 'not_on_page' then corrected_to = ''
      else corrected_to <> ''
    end
  )
);

comment on table public.value_reviews is
  'What a human said about a reading, after looking at the page beside it. This '
  'table is the only instrument Parchi has for its own success metric, so it '
  'records agreement as well as fault: without the ticks, zero corrections is '
  'indistinguishable from nobody having looked.';

comment on column public.value_reviews.read_analyte is
  'The reading is snapshotted rather than referenced. record_extraction deletes '
  'and rewrites every extracted_value on each re-read, so a foreign key here '
  'would destroy the measurement every time the engine runs again.';

comment on column public.value_reviews.corrected_to is
  'What the page says. It carries no anchor, so it never becomes an extracted '
  'value. A human retyping a number is a report about the reader, not evidence '
  'about the person.';

create unique index value_reviews_one_verdict_per_claim on public.value_reviews (
  document_id, page_index, read_analyte, read_value, line_verbatim
);

create index value_reviews_document_idx on public.value_reviews (document_id);

alter table public.value_reviews enable row level security;

create policy value_reviews_select on public.value_reviews
  for select using (
    exists (
      select 1
      from public.documents d
      where d.id = document_id and public.has_subject_access(d.subject_id)
    )
  );

revoke insert, update, delete on public.value_reviews from anon, authenticated;

create or replace function public.record_review(
  p_document_id uuid,
  p_verdict public.review_verdict,
  p_page_index integer,
  p_read_analyte text default '',
  p_read_value text default '',
  p_line_verbatim text default '',
  p_corrected_field text default '',
  p_corrected_to text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  doc public.documents%rowtype;
  engine text;
  review_id uuid;
begin
  select * into doc from public.documents where id = p_document_id;

  if doc.id is null or not public.has_subject_access(doc.subject_id) then
    raise exception 'no access to this document' using errcode = '42501';
  end if;

  select e.engine_version into engine
  from public.document_extractions e
  where e.document_id = p_document_id;

  insert into public.value_reviews (
    document_id, verdict, read_analyte, read_value, line_verbatim, page_index,
    corrected_field, corrected_to, engine_version, reviewed_by
  )
  values (
    p_document_id, p_verdict, coalesce(p_read_analyte, ''), coalesce(p_read_value, ''),
    coalesce(p_line_verbatim, ''), p_page_index, coalesce(p_corrected_field, ''),
    coalesce(p_corrected_to, ''), coalesce(engine, 'unknown'), auth.uid()
  )
  on conflict (document_id, page_index, read_analyte, read_value, line_verbatim)
  do update set
    verdict = excluded.verdict,
    corrected_field = excluded.corrected_field,
    corrected_to = excluded.corrected_to,
    engine_version = excluded.engine_version,
    reviewed_by = excluded.reviewed_by,
    created_at = now()
  returning id into review_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.reviewed', p_document_id);

  return review_id;
end;
$$;

create or replace function public.withdraw_review(
  p_document_id uuid,
  p_page_index integer,
  p_read_analyte text default '',
  p_read_value text default '',
  p_line_verbatim text default ''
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

  delete from public.value_reviews
  where document_id = p_document_id
    and page_index = p_page_index
    and read_analyte = coalesce(p_read_analyte, '')
    and read_value = coalesce(p_read_value, '')
    and line_verbatim = coalesce(p_line_verbatim, '');
end;
$$;

create or replace function public.correction_target()
returns numeric
language sql
immutable
as $$ select 0.10::numeric $$;

create or replace function public.correction_rate()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'reportsReviewed', count(distinct document_id),
    'readingsReviewed', count(*),
    'corrections', count(*) filter (where verdict <> 'correct'),
    'perReport', case
      when count(distinct document_id) = 0 then null
      else round(
        count(*) filter (where verdict <> 'correct')::numeric
          / count(distinct document_id), 2)
    end,
    'target', public.correction_target(),
    'byFault', jsonb_build_object(
      'wrongValue', count(*) filter (where verdict = 'wrong_value'),
      'wrongLabel', count(*) filter (where verdict = 'wrong_label'),
      'notOnPage', count(*) filter (where verdict = 'not_on_page'),
      'missed', count(*) filter (where verdict = 'missed')
    )
  )
  from public.value_reviews;
$$;

comment on function public.correction_rate is
  'The v0 extraction gate, in the unit parchi.md states it in: manual '
  'corrections per report. Only reports a human has actually reviewed count, '
  'because an unreviewed report contributes no evidence in either direction.';
