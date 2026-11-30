-- FitZone schema, RLS and helper functions.
-- Run this whole file once in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- tables ----------
create table public.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null default '',
  email         text not null,
  phone         text,
  role          text not null default 'user' check (role in ('user','admin')),
  date_of_birth date,
  height_cm     numeric(5,1) check (height_cm is null or height_cm between 50 and 260),
  weight_kg     numeric(5,1) check (weight_kg is null or weight_kg between 20 and 400),
  fitness_goal  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.trainers (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  specialty        text not null,
  bio              text,
  experience_years smallint not null default 0 check (experience_years >= 0),
  photo_url        text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.fitness_classes (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  category         text not null,
  level            text not null default 'all' check (level in ('all','beginner','intermediate','advanced')),
  trainer_id       uuid references public.trainers(id) on delete set null,
  schedule         timestamptz not null,
  duration_minutes smallint not null default 45 check (duration_minutes > 0),
  capacity         smallint not null default 20 check (capacity > 0),
  location         text not null default 'Studio 1',
  image_url        text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on public.fitness_classes (schedule);
create index on public.fitness_classes (category);

create table public.class_bookings (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.users(id) on delete cascade,
  class_id     uuid not null references public.fitness_classes(id) on delete cascade,
  status       text not null default 'booked' check (status in ('booked','cancelled')),
  cancelled_at timestamptz,
  created_at   timestamptz not null default now()
);
-- Prevents duplicate active bookings (a cancelled booking can be re-booked).
create unique index one_active_booking on public.class_bookings (user_id, class_id) where status = 'booked';
create index on public.class_bookings (class_id);

create table public.memberships (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  tier          smallint not null unique check (tier between 1 and 3),
  price_inr     integer not null check (price_inr >= 0),
  duration_days integer not null default 30 check (duration_days > 0),
  benefits      text[] not null default '{}',
  badge         text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- 'selected' = user picked a plan, NOT paid. 'active' = payment confirmed by an admin (or a payment webhook).
create table public.user_memberships (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.users(id) on delete cascade,
  membership_id     uuid not null references public.memberships(id) on delete restrict,
  status            text not null default 'selected' check (status in ('selected','active','expired','cancelled')),
  payment_status    text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  payment_reference text,
  start_date        timestamptz,
  end_date          timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create unique index one_open_membership on public.user_memberships (user_id) where status in ('selected','active');

create table public.workout_programs (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  level          text not null check (level in ('beginner','intermediate','advanced')),
  description    text,
  duration_weeks smallint not null default 4,
  days_per_week  smallint not null default 3,
  min_tier       smallint not null default 1 check (min_tier between 1 and 3),
  exercises      text[] not null default '{}',
  image_url      text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table public.nutrition_plans (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  goal        text not null,
  description text,
  calories    integer not null check (calories > 0),
  protein_g   integer not null default 0,
  carbs_g     integer not null default 0,
  fats_g      integer not null default 0,
  min_tier    smallint not null default 2 check (min_tier between 1 and 3),
  meals       text[] not null default '{}',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text not null,
  message    text not null check (char_length(message) between 10 and 2000),
  status     text not null default 'unread' check (status in ('unread','read')),
  created_at timestamptz not null default now()
);

create table public.progress_logs (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users(id) on delete cascade,
  log_date        date not null default current_date,
  weight_kg       numeric(5,1) check (weight_kg is null or weight_kg between 20 and 400),
  workout_minutes smallint check (workout_minutes is null or workout_minutes between 0 and 600),
  calories_burned integer check (calories_burned is null or calories_burned between 0 and 10000),
  notes           text,
  created_at      timestamptz not null default now()
);
create index on public.progress_logs (user_id, log_date desc);

-- updated_at triggers
do $$ declare t text; begin
  foreach t in array array['users','trainers','fitness_classes','memberships','user_memberships','workout_programs','nutrition_plans'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- auth integration ----------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;

-- Users can never promote themselves. Promote the first admin from the SQL editor (see README).
create or replace function public.protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role
     and coalesce(auth.role(), 'service_role') <> 'service_role'
     and not public.is_admin() then
    raise exception 'Not allowed to change role';
  end if;
  return new;
end $$;
create trigger protect_role before update on public.users
  for each row execute function public.protect_role();

-- ---------- atomic booking (row lock prevents overbooking and duplicates) ----------
create or replace function public.book_class(p_user uuid, p_class uuid)
returns public.class_bookings language plpgsql security definer set search_path = public as $$
declare c public.fitness_classes; taken int; b public.class_bookings;
begin
  select * into c from public.fitness_classes where id = p_class for update;
  if not found then raise exception 'CLASS_NOT_FOUND'; end if;
  if c.schedule <= now() then raise exception 'CLASS_STARTED'; end if;
  if exists (select 1 from public.class_bookings where user_id = p_user and class_id = p_class and status = 'booked') then
    raise exception 'ALREADY_BOOKED';
  end if;
  select count(*) into taken from public.class_bookings where class_id = p_class and status = 'booked';
  if taken >= c.capacity then raise exception 'CLASS_FULL'; end if;
  insert into public.class_bookings (user_id, class_id) values (p_user, p_class) returning * into b;
  return b;
end $$;
revoke all on function public.book_class(uuid, uuid) from public, anon, authenticated;
grant execute on function public.book_class(uuid, uuid) to service_role;

-- ---------- Row Level Security ----------
alter table public.users            enable row level security;
alter table public.trainers         enable row level security;
alter table public.fitness_classes  enable row level security;
alter table public.class_bookings   enable row level security;
alter table public.memberships      enable row level security;
alter table public.user_memberships enable row level security;
alter table public.workout_programs enable row level security;
alter table public.nutrition_plans  enable row level security;
alter table public.contact_messages enable row level security;
alter table public.progress_logs    enable row level security;

-- users: own row only; admins manage all. (Role changes are blocked by the trigger above.)
create policy users_select_own on public.users for select using (id = auth.uid() or public.is_admin());
create policy users_update_own on public.users for update using (id = auth.uid()) with check (id = auth.uid());
create policy users_admin_all  on public.users for all using (public.is_admin()) with check (public.is_admin());

-- public catalogue: anyone can read, only admins write
create policy trainers_read   on public.trainers         for select using (true);
create policy trainers_admin  on public.trainers         for all using (public.is_admin()) with check (public.is_admin());
create policy classes_read    on public.fitness_classes  for select using (true);
create policy classes_admin   on public.fitness_classes  for all using (public.is_admin()) with check (public.is_admin());
create policy plans_read      on public.memberships      for select using (is_active or public.is_admin());
create policy plans_admin     on public.memberships      for all using (public.is_admin()) with check (public.is_admin());
create policy programs_read   on public.workout_programs for select using (true);
create policy programs_admin  on public.workout_programs for all using (public.is_admin()) with check (public.is_admin());
create policy nutrition_read  on public.nutrition_plans  for select using (true);
create policy nutrition_admin on public.nutrition_plans  for all using (public.is_admin()) with check (public.is_admin());

-- bookings: users read their own. Creating/cancelling goes through the API (book_class function).
create policy bookings_select_own on public.class_bookings for select using (user_id = auth.uid() or public.is_admin());
create policy bookings_admin      on public.class_bookings for all using (public.is_admin()) with check (public.is_admin());

-- memberships held by users: read own; only admins / service role can activate (payment confirmation)
create policy um_select_own on public.user_memberships for select using (user_id = auth.uid() or public.is_admin());
create policy um_admin      on public.user_memberships for all using (public.is_admin()) with check (public.is_admin());

-- contact form: anyone may submit, only admins may read
create policy contact_insert on public.contact_messages for insert with check (char_length(message) between 10 and 2000);
create policy contact_admin  on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

-- progress: strictly private
create policy progress_own on public.progress_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Storage (trainer photos) ----------
insert into storage.buckets (id, name, public) values ('trainer-photos', 'trainer-photos', true)
on conflict (id) do nothing;
create policy trainer_photos_read on storage.objects for select using (bucket_id = 'trainer-photos');
create policy trainer_photos_admin_write on storage.objects for all
  using (bucket_id = 'trainer-photos' and public.is_admin())
  with check (bucket_id = 'trainer-photos' and public.is_admin());
