update public.subjects
set name_hash = coalesce(name_hash, 'unmigrated:' || id::text),
    name_enc = coalesce(name_enc, '')
where name_hash is null or name_enc is null;

alter table public.subjects
  alter column name_hash set not null,
  alter column name_enc set not null;

alter table public.subjects drop column if exists full_name;

comment on table public.subjects is
  'The person a record describes. The printed name is stored only as a keyed '
  'hash for matching and as ciphertext for display, so a dump of this table '
  'yields no readable names. Matching never merges two people automatically.';
