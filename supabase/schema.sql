-- Run in Supabase → SQL Editor.
create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  is_anonymous boolean not null default true,
  author_name text,
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 10 and 3000),
  category text not null default 'Other' check (category in
    ('School Environment','Education','Events','Student Activities','Infrastructure','Other')),
  status text not null default 'New' check (status in
    ('New','Under Review','Accepted','In Progress','Completed','Declined')),
  admin_notes text check (char_length(admin_notes) <= 3000),
  -- Anonymous rows can never contain a name:
  constraint anon_has_no_name check (
    (is_anonymous and author_name is null) or
    (not is_anonymous and char_length(trim(author_name)) between 1 and 80))
);
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.founders (
  id int primary key, name text not null check (char_length(name) <= 80),
  role text not null check (char_length(role) <= 120), bio text not null check (char_length(bio) <= 400));
insert into public.founders values
 (1,'Founder One','Co-founder','Believes every classroom improves when students are heard.'),
 (2,'Founder Two','Co-founder','Turns student ideas into concrete proposals.'),
 (3,'Founder Three','Co-founder','Keeps the platform simple, safe and trusted.');

create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

alter table public.suggestions enable row level security;
alter table public.admins      enable row level security;
alter table public.founders    enable row level security;

revoke all on public.suggestions, public.admins, public.founders from anon, authenticated;
grant insert on public.suggestions to anon, authenticated;
grant select, update, delete on public.suggestions to authenticated;
grant select on public.admins to authenticated;
grant select on public.founders to anon, authenticated;
grant update on public.founders to authenticated;

-- Anyone may submit (only as a fresh "New" row, no admin notes). Nobody public can read.
create policy "public can submit" on public.suggestions for insert to anon, authenticated
  with check (status = 'New' and admin_notes is null);
create policy "admins read"   on public.suggestions for select to authenticated using (public.is_admin());
create policy "admins update" on public.suggestions for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete" on public.suggestions for delete to authenticated using (public.is_admin());
create policy "read own admin row" on public.admins for select to authenticated using (user_id = auth.uid());
create policy "founders public read" on public.founders for select to anon, authenticated using (true);
create policy "admins edit founders" on public.founders for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- AFTER creating your admin user (Authentication → Users → Add user):
-- insert into public.admins select id from auth.users where email = 'you@school.org';
