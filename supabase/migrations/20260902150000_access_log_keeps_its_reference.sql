
alter table public.access_log
  drop constraint access_log_document_id_fkey;

comment on column public.access_log.document_id is
  'Deliberately not a foreign key. A deleted document must not be able to erase '
  'the record that it was opened.';
