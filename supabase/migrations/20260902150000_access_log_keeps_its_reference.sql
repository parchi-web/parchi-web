-- access_log declares itself append only and not mutable from the app, but its
-- document_id was a foreign key with 'on delete set null'. Deleting a document
-- rewrote every historical log line that mentioned it, so the log could no
-- longer answer which document was opened. A cascade is still a mutation.
--
-- The id is an opaque uuid and carries nothing about the person or the content,
-- so keeping it after deletion leaks nothing and is what makes the log worth
-- reading. 'You can see who looked' is a product promise, not a nice to have.

alter table public.access_log
  drop constraint access_log_document_id_fkey;

comment on column public.access_log.document_id is
  'Deliberately not a foreign key. A deleted document must not be able to erase '
  'the record that it was opened.';
