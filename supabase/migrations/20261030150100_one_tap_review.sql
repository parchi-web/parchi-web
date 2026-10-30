alter table public.value_reviews
  drop constraint value_reviews_faults_say_what_the_page_says;

alter table public.value_reviews
  add constraint value_reviews_nothing_is_retyped check (corrected_field = '' and corrected_to = '');

alter table public.value_reviews
  add constraint value_reviews_one_tap_verdicts check (verdict in ('correct', 'wrong', 'missed'));

comment on table public.value_reviews is
  'One tap per reading: it matches the page, it does not, or a line held a reading the '
  'engine missed. Nobody retypes a report. The taps exist to measure the reader, so '
  'agreement is recorded as well as fault.';

drop function if exists public.record_review(
  uuid, public.review_verdict, integer, text, text, text, text, text
);

create or replace function public.record_review(
  p_document_id uuid,
  p_verdict public.review_verdict,
  p_page_index integer,
  p_read_analyte text default '',
  p_read_value text default '',
  p_line_verbatim text default ''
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
    engine_version, reviewed_by
  )
  values (
    p_document_id, p_verdict, coalesce(p_read_analyte, ''), coalesce(p_read_value, ''),
    coalesce(p_line_verbatim, ''), p_page_index, coalesce(engine, 'unknown'), auth.uid()
  )
  on conflict (document_id, page_index, read_analyte, read_value, line_verbatim)
  do update set
    verdict = excluded.verdict,
    engine_version = excluded.engine_version,
    reviewed_by = excluded.reviewed_by,
    created_at = now()
  returning id into review_id;

  insert into public.access_log (subject_id, actor_profile_id, action, document_id)
  values (doc.subject_id, auth.uid(), 'document.reviewed', p_document_id);

  return review_id;
end;
$$;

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
      'wrong', count(*) filter (where verdict = 'wrong'),
      'missed', count(*) filter (where verdict = 'missed')
    )
  )
  from public.value_reviews;
$$;
