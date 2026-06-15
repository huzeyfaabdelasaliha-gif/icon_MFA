-- Adds the pending_signups table (varchar IDs to match SQLAlchemy model).
-- Run in Supabase Dashboard -> SQL Editor (idempotent).

create table if not exists public.pending_signups (
  id            varchar(36) primary key,
  username      varchar(64)  not null,
  email         varchar(255) not null,
  password_hash varchar(255) not null,
  signal_number varchar(32)  not null,
  otp_hash      varchar(255) not null,
  attempts      integer      not null default 0,
  expires_at    timestamptz  not null,
  created_at    timestamptz  not null default now()
);

create index if not exists ix_pending_signups_email on public.pending_signups(email);

alter table public.pending_signups disable row level security;
