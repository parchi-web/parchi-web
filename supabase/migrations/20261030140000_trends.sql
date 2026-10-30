create or replace function public.spelling_key(p_text text)
returns text
language sql
immutable
as $$
  select regexp_replace(lower(coalesce(p_text, '')), '[^a-z0-9]', '', 'g');
$$;

create or replace function public.unit_key(p_text text)
returns text
language sql
immutable
as $$
  select replace(replace(regexp_replace(lower(coalesce(p_text, '')), '[\s.]', '', 'g'), 'µ', 'u'), 'μ', 'u');
$$;

create table public.analyte_spellings (
  spelling_key text primary key,
  measurement text not null
);

comment on table public.analyte_spellings is
  'Printed spellings that name the same measurement. A spelling missing from this '
  'table only joins readings spelled the same way, because two names are never '
  'assumed to be one test.';

alter table public.analyte_spellings enable row level security;

create policy analyte_spellings_read on public.analyte_spellings
  for select to authenticated using (true);

insert into public.analyte_spellings (spelling_key, measurement)
select public.spelling_key(spelling), measurement
from (values
  ('Haemoglobin', 'Haemoglobin'),
  ('Hemoglobin', 'Haemoglobin'),
  ('Haemoglobin (Hb)', 'Haemoglobin'),
  ('Hemoglobin (Hb)', 'Haemoglobin'),
  ('Hb', 'Haemoglobin'),
  ('HGB', 'Haemoglobin'),
  ('Total WBC Count', 'Total leucocyte count'),
  ('Total Leucocyte Count', 'Total leucocyte count'),
  ('Total Leukocyte Count', 'Total leucocyte count'),
  ('TLC', 'Total leucocyte count'),
  ('WBC Count', 'Total leucocyte count'),
  ('WBC', 'Total leucocyte count'),
  ('Total WBC Count/TLC', 'Total leucocyte count'),
  ('Total Leucocyte Count (WBC)', 'Total leucocyte count'),
  ('RBC Count', 'Red cell count'),
  ('Red Blood Cell Count', 'Red cell count'),
  ('Erythrocytes', 'Red cell count'),
  ('RBC', 'Red cell count'),
  ('Total RBC Count', 'Red cell count'),
  ('Platelet Count', 'Platelet count'),
  ('Platelets', 'Platelet count'),
  ('PLT', 'Platelet count'),
  ('PCV', 'Haematocrit'),
  ('Haematocrit', 'Haematocrit'),
  ('Hematocrit', 'Haematocrit'),
  ('PCV/Hematocrit', 'Haematocrit'),
  ('HCT', 'Haematocrit'),
  ('MCV', 'MCV'),
  ('Mean Corpuscular Volume', 'MCV'),
  ('MCH', 'MCH'),
  ('Mean Corpuscular Hemoglobin', 'MCH'),
  ('MCHC', 'MCHC'),
  ('RDW', 'RDW'),
  ('RDW-CV', 'RDW'),
  ('RDW (Red Cell Distribution Width)', 'RDW'),
  ('Fasting Blood Sugar', 'Fasting glucose'),
  ('Fasting Plasma Glucose', 'Fasting glucose'),
  ('Glucose Fasting', 'Fasting glucose'),
  ('FBS', 'Fasting glucose'),
  ('Blood Sugar Fasting', 'Fasting glucose'),
  ('Post Prandial Blood Sugar', 'Post meal glucose'),
  ('PPBS', 'Post meal glucose'),
  ('Glucose PP', 'Post meal glucose'),
  ('HbA1c', 'HbA1c'),
  ('Glycosylated Haemoglobin', 'HbA1c'),
  ('Glycated Hemoglobin', 'HbA1c'),
  ('HbA1c (Glycosylated Hemoglobin)', 'HbA1c'),
  ('Serum Creatinine', 'Creatinine'),
  ('Creatinine', 'Creatinine'),
  ('Blood Urea', 'Urea'),
  ('Urea', 'Urea'),
  ('Serum Urea', 'Urea'),
  ('BUN', 'Blood urea nitrogen'),
  ('Blood Urea Nitrogen', 'Blood urea nitrogen'),
  ('Uric Acid', 'Uric acid'),
  ('Serum Uric Acid', 'Uric acid'),
  ('Total Cholesterol', 'Total cholesterol'),
  ('Cholesterol', 'Total cholesterol'),
  ('Serum Cholesterol', 'Total cholesterol'),
  ('Triglycerides', 'Triglycerides'),
  ('Serum Triglycerides', 'Triglycerides'),
  ('HDL Cholesterol', 'HDL cholesterol'),
  ('HDL', 'HDL cholesterol'),
  ('LDL Cholesterol', 'LDL cholesterol'),
  ('LDL', 'LDL cholesterol'),
  ('TSH', 'TSH'),
  ('Thyroid Stimulating Hormone', 'TSH'),
  ('TSH (Ultrasensitive)', 'TSH'),
  ('T3', 'Total T3'),
  ('Total T3', 'Total T3'),
  ('T4', 'Total T4'),
  ('Total T4', 'Total T4'),
  ('SGPT', 'ALT'),
  ('ALT', 'ALT'),
  ('SGPT (ALT)', 'ALT'),
  ('ALT (SGPT)', 'ALT'),
  ('SGOT', 'AST'),
  ('AST', 'AST'),
  ('SGOT (AST)', 'AST'),
  ('AST (SGOT)', 'AST'),
  ('Total Bilirubin', 'Total bilirubin'),
  ('Bilirubin Total', 'Total bilirubin'),
  ('Serum Bilirubin (Total)', 'Total bilirubin'),
  ('Vitamin D', 'Vitamin D'),
  ('25-OH Vitamin D', 'Vitamin D'),
  ('Vitamin D Total (25-OH)', 'Vitamin D'),
  ('Vitamin B12', 'Vitamin B12'),
  ('Serum Sodium', 'Sodium'),
  ('Sodium', 'Sodium'),
  ('Serum Potassium', 'Potassium'),
  ('Potassium', 'Potassium'),
  ('ESR', 'ESR'),
  ('Erythrocyte Sedimentation Rate', 'ESR')
) as seed(spelling, measurement);

create or replace function public.subject_trends(p_subject_id uuid)
returns jsonb
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.has_subject_access(p_subject_id) then
    raise exception 'no access to this person' using errcode = '42501';
  end if;

  with base as (
    select
      v.id,
      v.document_id,
      v.page_index,
      v.analyte_verbatim,
      v.value_verbatim,
      v.unit_verbatim,
      v.range_verbatim,
      d.observed_on,
      coalesce(s.measurement, v.analyte_verbatim) as measurement,
      coalesce(s.measurement, public.spelling_key(v.analyte_verbatim)) as measurement_key,
      public.unit_key(v.unit_verbatim) as unit_key,
      case
        when v.value_verbatim ~ '^\s*[0-9][0-9,]*(\.[0-9]+)?\s*$'
          then replace(v.value_verbatim, ',', '')::numeric
      end as amount,
      substring(v.range_verbatim from '^\s*([0-9]+(?:\.[0-9]+)?)\s*(?:-|to|–)')::numeric as low,
      substring(v.range_verbatim from '(?:-|to|–)\s*([0-9]+(?:\.[0-9]+)?)')::numeric as high
    from public.extracted_values v
    join public.documents d on d.id = v.document_id
    left join public.analyte_spellings s on s.spelling_key = public.spelling_key(v.analyte_verbatim)
    where d.subject_id = p_subject_id
  ),
  one_per_document as (
    select distinct on (measurement_key, unit_key, document_id) *
    from base
    where amount is not null and observed_on is not null
    order by measurement_key, unit_key, document_id, page_index, id
  ),
  series as (
    select
      measurement_key,
      unit_key,
      min(measurement) as measurement,
      (array_agg(unit_verbatim order by observed_on desc))[1] as unit,
      array_agg(distinct analyte_verbatim) as spellings,
      count(*) as points,
      jsonb_agg(
        jsonb_build_object(
          'valueId', id,
          'documentId', document_id,
          'pageIndex', page_index,
          'on', observed_on,
          'printed', value_verbatim,
          'amount', amount,
          'range', range_verbatim,
          'low', low,
          'high', high
        ) order by observed_on, document_id
      ) as readings
    from one_per_document
    group by measurement_key, unit_key
  )
  select jsonb_build_object(
    'series', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'measurement', measurement,
          'unit', unit,
          'spellings', to_jsonb(spellings),
          'readings', readings
        ) order by measurement
      )
      from series where points >= 2
    ), '[]'::jsonb),
    'once', (select count(*) from series where points = 1),
    'split', coalesce((
      select jsonb_agg(distinct measurement)
      from series s1
      where exists (
        select 1 from series s2
        where s2.measurement_key = s1.measurement_key and s2.unit_key <> s1.unit_key
      )
    ), '[]'::jsonb),
    'undated', (
      select count(distinct measurement_key) from base
      where amount is not null and observed_on is null
    ),
    'worded', (select count(*) from base where amount is null)
  )
  into result;

  return result;
end;
$$;
