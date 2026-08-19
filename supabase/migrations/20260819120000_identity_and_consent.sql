create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text,
  avatar_seed text not null,
  created_at timestamptz not null default now()
);

comment on table public.profiles is
  'The account holder. Distinct from the person a record describes.';

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  date_of_birth date,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now()
);

comment on table public.subjects is
  'The person a record describes. Under DPDP this person is the Data Principal, '
  'which is why they are never collapsed into the account holder.';

create type public.subject_relationship as enum (
  'self', 'parent', 'spouse', 'child', 'sibling', 'other'
);

create type public.access_role as enum ('owner', 'caregiver', 'viewer');

create table public.subject_access (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  relationship public.subject_relationship not null,
  role public.access_role not null default 'caregiver',
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (subject_id, profile_id)
);

comment on table public.subject_access is
  'The consent record between an account holder and a subject. Access is a row '
  'that can be revoked, never an implicit property of ownership.';

create index subject_access_profile_idx
  on public.subject_access (profile_id)
  where revoked_at is null;

create type public.input_class as enum ('native_text', 'scan', 'photo');

create type public.document_status as enum (
  'received', 'scanning', 'classified', 'extracting', 'needs_review', 'filed', 'failed'
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  storage_path text not null unique,
  original_filename_hash text not null,
  byte_size bigint not null check (byte_size > 0),
  content_type text not null,
  input_class public.input_class,
  status public.document_status not null default 'received',
  page_count integer check (page_count is null or page_count > 0),
  created_at timestamptz not null default now()
);

comment on column public.documents.original_filename_hash is
  'Filenames routinely carry a patient name and a diagnosis, so the raw name is '
  'never stored here and never reaches a log.';

create index documents_subject_idx on public.documents (subject_id, created_at desc);

create table public.access_log (
  id bigint generated always as identity primary key,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  actor_profile_id uuid references public.profiles (id) on delete set null,
  action text not null,
  document_id uuid references public.documents (id) on delete set null,
  occurred_at timestamptz not null default now()
);

comment on table public.access_log is
  'Append only. Readable by the subject''s holders, never mutable from the app.';

create index access_log_subject_idx on public.access_log (subject_id, occurred_at desc);

create or replace function public.has_subject_access(target uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.subject_access sa
    where sa.subject_id = target
      and sa.profile_id = auth.uid()
      and sa.revoked_at is null
  );
$$;

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_access enable row level security;
alter table public.documents enable row level security;
alter table public.access_log enable row level security;

create policy profiles_self_select on public.profiles
  for select using (id = auth.uid());

create policy profiles_self_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy subjects_select on public.subjects
  for select using (public.has_subject_access(id));

create policy subjects_insert on public.subjects
  for insert with check (created_by = auth.uid());

create policy subjects_update on public.subjects
  for update using (public.has_subject_access(id));

create policy subject_access_select on public.subject_access
  for select using (profile_id = auth.uid() or public.has_subject_access(subject_id));

create policy subject_access_insert on public.subject_access
  for insert with check (profile_id = auth.uid() or public.has_subject_access(subject_id));

create policy documents_select on public.documents
  for select using (public.has_subject_access(subject_id));

create policy documents_insert on public.documents
  for insert with check (
    uploaded_by = auth.uid() and public.has_subject_access(subject_id)
  );

create policy documents_delete on public.documents
  for delete using (public.has_subject_access(subject_id));

create policy access_log_select on public.access_log
  for select using (public.has_subject_access(subject_id));

revoke insert, update, delete on public.access_log from anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, avatar_seed)
  values (new.id, new.email, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
