-- page_ledger.document_id was a foreign key with 'on delete set null', so
-- discarding a document silently blanked the reference on both the charge and
-- the refund. The ledger then holds a +1 and a -1 that cannot be reconciled
-- against anything.
--
-- An append only ledger must outlive the row it charged for, so the reference
-- becomes a plain uuid. A dangling id is the correct outcome here: the document
-- is gone on purpose, and the accounting record is not.

alter table public.page_ledger
  drop constraint page_ledger_document_id_fkey;

comment on column public.page_ledger.document_id is
  'Deliberately not a foreign key. The document may be deleted; the record of '
  'what its pages cost may not.';

create index page_ledger_document_idx
  on public.page_ledger (document_id)
  where document_id is not null;
