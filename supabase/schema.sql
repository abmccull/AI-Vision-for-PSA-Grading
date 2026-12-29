-- Proposed local schema. Not applied by this repository.
-- Estimates currently persist in the browser, not in Postgres.

create table if not exists public.grade_estimates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  file_name text not null,
  grade text not null,
  confidence numeric not null,
  notes jsonb not null default '[]'::jsonb
);

alter table public.grade_estimates enable row level security;
