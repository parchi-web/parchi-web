
alter table public.page_ledger
  drop constraint page_ledger_document_id_fkey;

comment on column public.page_ledger.document_id is
  'Deliberately not a foreign key. The document may be deleted; the record of '
  'what its pages cost may not.';

create index page_ledger_document_idx
  on public.page_ledger (document_id)
  where document_id is not null;
