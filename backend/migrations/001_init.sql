-- Signal MFA PoC — Supabase schema (idempotent, varchar IDs to match SQLAlchemy model)
-- Run in Supabase Dashboard → SQL Editor.

-- Drop existing tables if they were created with uuid columns (safe for PoC)
drop table if exists public.otp_challenges cascade;
drop table if exists public.users cascade;

create table public.users (
  id            varchar(36) primary key,
  email         varchar(255) not null unique,
  username      varchar(64)  not null unique,
  password_hash varchar(255) not null,
  signal_number varchar(32)  not null,
  created_at    timestamptz  not null default now()
);

create index ix_users_email on public.users(email);
create index ix_users_username on public.users(username);

create table public.otp_challenges (
  id          varchar(36) primary key,
  user_id     varchar(36) not null references public.users(id) on delete cascade,
  otp_hash    varchar(255) not null,
  expires_at  timestamptz  not null,
  consumed    boolean      not null default false,
  created_at  timestamptz  not null default now()
);

create index ix_otp_user on public.otp_challenges(user_id);
create index ix_otp_user_consumed_expires
  on public.otp_challenges(user_id, consumed, expires_at);

-- Server-side trust boundary: backend uses Postgres role directly, not anon/JWT.
alter table public.users disable row level security;
alter table public.otp_challenges disable row level security;
