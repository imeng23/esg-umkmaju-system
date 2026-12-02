-- Skema awal database UMKMAJU untuk Supabase (PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_date date not null,
  kind text not null check (kind in ('Pemasukan','Pengeluaran')),
  category text not null,
  description text not null,
  amount numeric(16,2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.esg_scores (
  id uuid primary key default gen_random_uuid(),
  score_month date not null unique,
  score integer not null check (score between 0 and 100),
  category text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reward_transactions (
  id uuid primary key default gen_random_uuid(),
  reward_date date not null default current_date,
  points integer not null,
  activity text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Data contoh sesuai mockup Oktober 2026
insert into public.esg_scores (score_month, score, category) values
('2026-05-01',48,'Good'),('2026-06-01',55,'Good'),
('2026-07-01',62,'Good'),('2026-08-01',58,'Good'),
('2026-09-01',53,'Good'),('2026-10-01',41,'Partial')
on conflict (score_month) do nothing;

-- Untuk penggunaan multi-pengguna, aktifkan Supabase Auth dan RLS,
-- lalu tambahkan kolom user_id pada tabel dan kebijakan akses per pengguna.
-- Jangan aktifkan akses publik tanpa kebijakan keamanan yang sesuai.
