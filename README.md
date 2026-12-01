# STDNT VOICE

React (Vite) + Supabase student feedback platform.

## Setup
1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql` (tables, constraints, RLS).
3. Authentication → Users → **Add user** (email + strong password). Then run:
   `insert into public.admins select id from auth.users where email = 'you@school.org';`
4. Authentication → Providers → Email: **disable "Allow new users to sign up"** so nobody can self-register.
5. `cp .env.example .env` and fill in Project URL + **anon** key (never the service_role key).
6. `npm install && npm run dev`. Students use `/`; admins use `/#/admin`.
7. Deploy (Vercel/Netlify): set the same two env vars. Build: `npm run build`.

## Security model
- Public (anon) can only INSERT new suggestions (status forced to "New", no notes). They cannot read anything.
- Only users listed in `admins` can read/update/delete suggestions and edit founders (checked in the database via RLS, not the UI).
- A DB constraint guarantees anonymous rows contain no name; the app stores no IP, email or device data.
- Consider enabling Supabase CAPTCHA/rate limits against spam.
