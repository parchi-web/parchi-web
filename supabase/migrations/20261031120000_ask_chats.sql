create table public.ask_chats (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index ask_chats_recent_idx on public.ask_chats (profile_id, updated_at desc);

create table public.ask_turns (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.ask_chats (id) on delete cascade,
  question text not null,
  result jsonb not null,
  document_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create index ask_turns_chat_idx on public.ask_turns (chat_id, created_at);
create index ask_turns_documents_idx on public.ask_turns using gin (document_ids);

comment on column public.ask_turns.document_ids is
  'Every document this answer quoted. Deleting a document promises its values are '
  'gone, and a saved answer is a copy of them, so the turn goes with the document.';

alter table public.ask_chats enable row level security;
alter table public.ask_turns enable row level security;

create policy ask_chats_own on public.ask_chats
  for all
  using (profile_id = auth.uid() and public.has_subject_access(subject_id))
  with check (profile_id = auth.uid() and public.has_subject_access(subject_id));

create policy ask_turns_own on public.ask_turns
  for all
  using (
    exists (
      select 1 from public.ask_chats c
      where c.id = chat_id and c.profile_id = auth.uid() and public.has_subject_access(c.subject_id)
    )
  )
  with check (
    exists (
      select 1 from public.ask_chats c
      where c.id = chat_id and c.profile_id = auth.uid() and public.has_subject_access(c.subject_id)
    )
  );

create or replace function public.forget_answers_citing_document()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  touched uuid[];
begin
  with gone as (
    delete from public.ask_turns t
    where old.id = any (t.document_ids)
    returning t.chat_id
  )
  select coalesce(array_agg(distinct chat_id), '{}') into touched from gone;

  delete from public.ask_chats c
  where c.id = any (touched)
    and not exists (select 1 from public.ask_turns t where t.chat_id = c.id);

  update public.ask_chats c
  set title = left((
    select t.question from public.ask_turns t
    where t.chat_id = c.id
    order by t.created_at
    limit 1
  ), 80)
  where c.id = any (touched);

  return old;
end;
$$;

create trigger documents_forget_answers
  before delete on public.documents
  for each row execute function public.forget_answers_citing_document();
