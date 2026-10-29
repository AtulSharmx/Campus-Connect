-- 0001: extensions, enums, tables
create extension if not exists pg_trgm with schema extensions;

create type public.user_role as enum ('student', 'club_head', 'admin');
create type public.recruitment_status as enum ('recruiting_now', 'opens_soon', 'open_all_year', 'closed', 'info_coming');
create type public.data_label as enum ('confirmed_by_president', 'university_list', 'info_coming');
create type public.announcement_scope as enum ('university', 'club');
create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.question_status as enum ('new', 'answered', 'ignored');

-- One-row settings table. show_sample_data is THE switch for all sample rows.
create table public.app_settings (
  id boolean primary key default true check (id),
  show_sample_data boolean not null default true
);
insert into public.app_settings default values;

create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  category text not null check (length(trim(category)) between 1 and 60),
  block text,
  floor text,
  room text,
  directions_note text,
  opening_hours text,
  data_checked_at date,
  is_published boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 80),
  reg_no text not null unique check (reg_no ~ '^[A-Z0-9][A-Z0-9/-]{3,29}$'),
  course text not null check (length(course) between 1 and 60),
  year smallint not null check (year between 1 and 6),
  block_place_id uuid references public.places (id) on delete set null,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  role public.user_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text,
  short_description text,
  what_you_do text[] check (what_you_do is null or cardinality(what_you_do) <= 3),
  time_commitment text,
  eligibility text,
  selection_process text,
  recruitment_status public.recruitment_status not null default 'info_coming',
  recruitment_note text,
  recruitment_last_date date,
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://'),
  register_url text check (register_url is null or register_url ~ '^https://'),
  place_id uuid references public.places (id) on delete set null,
  show_president boolean not null default false,
  data_label public.data_label not null default 'info_coming',
  data_checked_at date,
  logo_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- President / faculty names live apart from clubs so RLS can hide them row-wise
-- when show_president is false (see README > Decisions).
create table public.club_contacts (
  club_id uuid primary key references public.clubs (id) on delete cascade,
  president_name text,
  faculty_coordinator text
);

-- A club_head is linked to exactly one club (unique user_id).
create table public.club_admins (
  club_id uuid not null references public.clubs (id) on delete cascade,
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  primary key (club_id, user_id)
);

create table public.club_follows (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  club_id uuid not null references public.clubs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  scope public.announcement_scope not null,
  club_id uuid references public.clubs (id) on delete cascade,
  title text not null check (length(trim(title)) between 2 and 140),
  body text not null check (length(body) <= 5000),
  image_url text,
  place_id uuid references public.places (id) on delete set null,
  event_date date,
  is_pinned boolean not null default false,
  status public.review_status not null default 'pending',
  reject_reason text,
  created_by uuid references public.profiles (id) on delete set null,
  approved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  check ((scope = 'club') = (club_id is not null))
);
create index announcements_feed_idx on public.announcements (status, created_at desc);
create index announcements_event_idx on public.announcements (event_date) where event_date is not null;

-- Club detail edits by a club_head wait here until an admin applies them.
create table public.club_edits (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs (id) on delete cascade,
  changes jsonb not null check (jsonb_typeof(changes) = 'object'),
  status public.review_status not null default 'pending',
  reject_reason text,
  submitted_by uuid default auth.uid() references public.profiles (id) on delete set null,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- "Know a club that is missing?" form. Stores no user id.
create table public.club_suggestions (
  id uuid primary key default gen_random_uuid(),
  text text not null check (length(trim(text)) between 2 and 500),
  status public.question_status not null default 'new',
  created_at timestamptz not null default now()
);

create table public.faq_cards (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  question_en text not null,
  question_hi text,
  question_hinglish text,
  answer text not null,
  place_id uuid references public.places (id) on delete set null,
  owner text,
  data_checked_at date,
  is_published boolean not null default false,
  is_most_asked boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.faq_aliases (
  id uuid primary key default gen_random_uuid(),
  faq_id uuid not null references public.faq_cards (id) on delete cascade,
  text text not null check (length(trim(text)) between 1 and 200)
);
create index faq_aliases_faq_idx on public.faq_aliases (faq_id);

-- Anonymous: never stores who asked.
create table public.unanswered_questions (
  id uuid primary key default gen_random_uuid(),
  text_scrubbed text not null unique,
  times_asked integer not null default 1,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  status public.question_status not null default 'new'
);
