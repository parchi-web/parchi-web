alter table public.profiles
  add column ai_consent_at timestamptz;

comment on column public.profiles.ai_consent_at is
  'When this person agreed to send test names, values and dates to the AI provider. '
  'Null means Ask stays on plain search and nothing leaves Parchi.';
