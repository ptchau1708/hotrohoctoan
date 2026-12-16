-- GIẢ LẬP tối thiểu Supabase + OPEN-EDU để chạy thử migration trên PostgreSQL cục bộ.
-- Các hàm v2.* chép theo mã nguồn OPEN-EDU (đọc từ pg_proc ngày 09/12/2026), rút gọn phần không liên quan.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
create schema v2;
grant usage on schema v2 to authenticated, service_role;
create table v2.profiles (id uuid primary key, role text not null, name text, class_id text, grade smallint,
  username text, avatar_mascot text, avatar_color text, settings jsonb not null default '{}', external_code text);
create table v2.classes (id text primary key, name text not null, grade smallint, teacher_id uuid, academic_year text);
create table v2.class_members (class_id text, user_id uuid, role text, joined_at timestamptz default now(), team_id text, primary key (class_id, user_id));
create table v2.guardian_links (parent_id uuid, student_id uuid, primary key (parent_id, student_id));
create table v2.skills (code text primary key, grade smallint, topic text, short text,
  subject text not null default 'toan', strand text, text text, prereqs text[] not null default '{}', position int,
  hidden boolean not null default false, custom boolean not null default false);
create table v2.misconceptions (code text primary key, text text, kid_hint text, skill_code text, root_skill text);
grant select on all tables in schema v2 to authenticated, service_role;

create function v2.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from v2.profiles p where p.id = auth.uid() and p.role = 'admin') $$;
create function v2.is_staff() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from v2.profiles p where p.id = auth.uid() and p.role in ('teacher', 'admin')) $$;
create function v2.class_ids_of(p_user uuid) returns setof text language sql stable security definer set search_path = '' as $$ select m.class_id from v2.class_members m where m.user_id = p_user union select p.class_id from v2.profiles p where p.id = p_user and p.class_id is not null $$;
create function v2.is_member_of_class(p_class text) returns boolean language sql stable security definer set search_path = '' as $$ select p_class is not null and exists (select 1 from v2.class_ids_of(auth.uid()) c where c = p_class) $$;
create function v2.is_teacher_of_class(p_class text) returns boolean language sql stable security definer set search_path = '' as $$
  select v2.is_admin() or (p_class is not null and v2.is_staff() and (
    exists (select 1 from v2.classes c where c.id = p_class and c.teacher_id = auth.uid())
    or exists (select 1 from v2.class_members m where m.class_id = p_class and m.user_id = auth.uid() and m.role = 'teacher'))) $$;
create function v2.is_teacher_of_student(p_student uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select v2.is_admin() or (v2.is_staff() and exists (
    select 1 from (select m.class_id from v2.class_members m where m.user_id = p_student and m.role = 'student'
                   union select p.class_id from v2.profiles p where p.id = p_student and p.class_id is not null) s
    where v2.is_teacher_of_class(s.class_id))) $$;
create function v2.is_guardian_of(p_student uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from v2.guardian_links g where g.parent_id = auth.uid() and g.student_id = p_student) $$;
create function v2.shares_class_with(p_user uuid) returns boolean language sql stable security definer set search_path = 'v2', 'public' as $$
  select exists (select 1 from v2.class_ids_of(p_user) a join v2.class_ids_of(auth.uid()) b on a = b) $$;
create function v2.can_see_class(p_class text) returns boolean language sql stable security definer set search_path = 'v2', 'public' as $$
  select v2.is_staff() or v2.is_member_of_class(p_class)
      or exists (select 1 from v2.guardian_links g where g.parent_id = auth.uid() and exists (select 1 from v2.class_ids_of(g.student_id) c where c = p_class)) $$;
create function v2.can_see_profile(p_id uuid, p_role text) returns boolean language sql stable security definer set search_path = 'v2', 'public' as $$
  select p_id = auth.uid() or p_role in ('teacher', 'admin') or v2.is_staff() or v2.is_guardian_of(p_id) or v2.shares_class_with(p_id) $$;
grant execute on all functions in schema v2 to authenticated, service_role;

-- Quyền đọc (RLS) chép theo OPEN-LMS-V2 ngày 16/12/2026; phần ghi không cần cho kiểm thử.
alter table v2.profiles enable row level security;
alter table v2.classes enable row level security;
alter table v2.class_members enable row level security;
alter table v2.guardian_links enable row level security;
alter table v2.skills enable row level security;
alter table v2.misconceptions enable row level security;
create policy profiles_read on v2.profiles for select to authenticated using (v2.can_see_profile(id, role));
create policy classes_read on v2.classes for select to authenticated using (v2.can_see_class(id));
create policy class_members_read on v2.class_members for select to authenticated
  using (v2.is_staff() or user_id = auth.uid() or v2.is_member_of_class(class_id) or v2.is_guardian_of(user_id));
create policy guardian_links_read on v2.guardian_links for select to authenticated
  using (parent_id = auth.uid() or student_id = auth.uid() or v2.is_teacher_of_student(student_id));
create policy skills_read on v2.skills for select to authenticated using (true);
create policy misconceptions_read on v2.misconceptions for select to authenticated using (true);

-- Người dùng thử
insert into v2.profiles values
 ('00000000-0000-0000-0000-00000000000a', 'admin',   'Quản trị', null, null),
 ('00000000-0000-0000-0000-0000000000a1', 'teacher', 'GV 5A2', null, null),
 ('00000000-0000-0000-0000-0000000000a2', 'teacher', 'GV 5A1', null, null),
 ('00000000-0000-0000-0000-0000000000a3', 'teacher', 'Tổ trưởng', null, null),
 ('00000000-0000-0000-0000-0000000000b1', 'student', 'HS 1', 'c-5a2', 5),
 ('00000000-0000-0000-0000-0000000000b2', 'student', 'HS 2', 'c-5a1', 5),
 ('00000000-0000-0000-0000-0000000000c1', 'parent',  'PH 1', null, null);
insert into v2.classes values ('c-5a2', '5A2', 5, '00000000-0000-0000-0000-0000000000a1', '2026-2027'), ('c-5a1', '5A1', 5, '00000000-0000-0000-0000-0000000000a2', '2026-2027');
insert into v2.guardian_links values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000b1');
