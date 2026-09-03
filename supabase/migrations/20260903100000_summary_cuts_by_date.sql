drop function if exists public.subject_summary(uuid);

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
    select analyte, observed_on, reading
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
    ) as per_analyte
    order by observed_on desc nulls last, analyte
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
        'The most recent reading of each value, newest first. %s of %s values shown.',
        jsonb_array_length(latest), analytes_total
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
