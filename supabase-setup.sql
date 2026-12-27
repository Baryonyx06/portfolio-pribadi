-- Jalankan seluruh SQL ini di Supabase > SQL Editor.
-- Tabel daftar admin. Pengunjung publik tidak dapat membaca atau mengubah tabel ini.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

-- Konten profil tunggal.
create table if not exists public.site_content (
  id integer primary key check (id = 1),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

-- Daftar karya.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  description text,
  image_url text,
  created_at timestamptz not null default now()
);
alter table public.projects enable row level security;

-- Helper function: hanya mengembalikan true jika user login tercatat sebagai admin.
create or replace function public.is_portfolio_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to authenticated;

-- Pengunjung boleh membaca profil dan karya.
drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content" on public.site_content
for select to anon, authenticated using (true);
drop policy if exists "Admins can insert site content" on public.site_content;
create policy "Admins can insert site content" on public.site_content
for insert to authenticated with check (public.is_portfolio_admin());
drop policy if exists "Admins can update site content" on public.site_content;
create policy "Admins can update site content" on public.site_content
for update to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects" on public.projects
for select to anon, authenticated using (true);
drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects" on public.projects
for insert to authenticated with check (public.is_portfolio_admin());
drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects" on public.projects
for update to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());
drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects" on public.projects
for delete to authenticated using (public.is_portfolio_admin());

-- Bucket gambar publik: foto dapat dilihat publik, upload dan hapus hanya admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-images','portfolio-images',true,2097152,array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=true, file_size_limit=2097152,
allowed_mime_types=array['image/png','image/jpeg','image/webp'];

drop policy if exists "Public can view portfolio images" on storage.objects;
create policy "Public can view portfolio images" on storage.objects
for select to anon, authenticated using (bucket_id = 'portfolio-images');
drop policy if exists "Admins can upload portfolio images" on storage.objects;
create policy "Admins can upload portfolio images" on storage.objects
for insert to authenticated with check (bucket_id = 'portfolio-images' and public.is_portfolio_admin());
drop policy if exists "Admins can update portfolio images" on storage.objects;
create policy "Admins can update portfolio images" on storage.objects
for update to authenticated using (bucket_id = 'portfolio-images' and public.is_portfolio_admin())
with check (bucket_id = 'portfolio-images' and public.is_portfolio_admin());
drop policy if exists "Admins can delete portfolio images" on storage.objects;
create policy "Admins can delete portfolio images" on storage.objects
for delete to authenticated using (bucket_id = 'portfolio-images' and public.is_portfolio_admin());

-- Isi awal agar profil langsung tersedia; ubah dari dashboard admin setelah login.
insert into public.site_content (id,content) values (1,'{
"name":"Nama Anda",
"role":"Creative Professional & Developer",
"bio":"Saya membuat pengalaman digital yang fungsional, sederhana, dan bermakna.",
"location":"Bandung, Indonesia",
"focus":"Digital & Kreatif",
"email":"hello@example.com",
"whatsapp":"6281234567890",
"availability":"TERBUKA UNTUK PELUANG BARU",
"intro":"Membangun ide menjadi sesuatu yang nyata melalui kreativitas, ketelitian, dan proses yang konsisten.",
"about":"Saya percaya hasil yang baik datang dari rasa ingin tahu, kemauan belajar, dan perhatian terhadap detail.",
"profile_image":"assets/profile-placeholder.svg"
}'::jsonb) on conflict (id) do nothing;