-- =====================================================================================
-- App "Hỗ trợ học toán" — schema riêng `hotrotoan` trong dự án Supabase của OPEN-EDU
-- BẢN THIẾT KẾ ĐỂ DUYỆT. CHƯA CHẠY LÊN SUPABASE.
-- Đã chạy thử cú pháp và RLS trên PostgreSQL 16 cục bộ với bản giả lập các bảng/hàm OPEN-EDU
-- (xem sql/test/). Trước khi chạy thật cần: (1) thầy/cô duyệt; (2) chạy trên nhánh (branch)
-- Supabase trước; (3) thêm `hotrotoan` vào "Exposed schemas" của Data API.
--
-- Nguyên tắc:
--   • Không sửa bảng nào của OPEN-EDU. Chỉ ĐỌC v2.skills, v2.classes, v2.profiles… và dùng lại
--     các hàm phân quyền có sẵn: v2.is_admin, v2.is_staff, v2.is_teacher_of_class,
--     v2.is_teacher_of_student, v2.is_guardian_of, v2.is_member_of_class, v2.class_ids_of.
--   • Mọi bảng bật RLS. Học sinh KHÔNG đọc được đáp án: đáp án nằm ở item_keys / item_distractors
--     (chỉ giáo viên), giống cách OPEN-EDU tách v2.items và v2.item_keys.
--   • Kết quả làm bài (sessions, attempts, skill_states, profile_sync) chỉ Edge Function ghi
--     (khóa service_role), trình duyệt không ghi trực tiếp.
--   • Nội dung giáo viên nạp (tình huống, câu hỏi, mã mới) vào trạng thái "chờ duyệt";
--     người duyệt (quản trị hoặc tổ trưởng trong bảng reviewers) bấm duyệt thì học sinh mới thấy.
--   • Không lưu tên học sinh trong ngân hàng nội dung; sổ "lỗi sai thực tế" chỉ lưu số lượng.
-- =====================================================================================

begin;

create schema if not exists hotrotoan;
comment on schema hotrotoan is 'App Hỗ trợ học toán (lớp 5, KNTT) — dữ liệu riêng, cắm vào OPEN-EDU';

-- ---------------------------------------------------------------------------------
-- 0. Hàm tiện ích
-- ---------------------------------------------------------------------------------
create or replace function hotrotoan.cham_cap_nhat() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------------
-- 1. Người duyệt nội dung (tổ trưởng chuyên môn…)
-- ---------------------------------------------------------------------------------
create table hotrotoan.reviewers (
  user_id    uuid primary key references v2.profiles(id) on delete cascade,
  added_by   uuid references v2.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table hotrotoan.reviewers is 'Giáo viên được duyệt tình huống, câu hỏi, mã sai lầm mới (ngoài quản trị)';

create or replace function hotrotoan.la_nguoi_duyet() returns boolean
language sql stable security definer set search_path = '' as $$
  select v2.is_admin() or exists (select 1 from hotrotoan.reviewers r where r.user_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------------
-- 2. Danh mục: bài KNTT, mã sai lầm
-- ---------------------------------------------------------------------------------
create table hotrotoan.kntt_lessons (
  id          smallint primary key check (id between 1 and 99), -- số bài trong SGK Toán 5 KNTT
  grade       smallint not null default 5 check (grade between 1 and 5),
  title       text,
  chapter     text,
  skill_codes text[] not null default '{}',                    -- mã kĩ năng OPEN-EDU của bài
  updated_at  timestamptz not null default now()
);
create trigger kntt_lessons_cap_nhat before update on hotrotoan.kntt_lessons for each row execute function hotrotoan.cham_cap_nhat();

create table hotrotoan.misconceptions (
  code          text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{2,59}$'),
  origin        text not null check (origin in ('openedu', 'proposed', 'school')),
                -- openedu: có trên v2.misconceptions · proposed: app đề xuất · school: giáo viên trường tạo
  name          text not null,
  description   text not null,
  kid_hint      text check (char_length(kid_hint) <= 150),
  skill_code    text references v2.skills(code),
  root_skill    text references v2.skills(code),
  review_status text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  created_by    uuid references v2.profiles(id) on delete set null,
  reviewed_by   uuid references v2.profiles(id) on delete set null,
  reviewed_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table hotrotoan.misconceptions is 'Mã sai lầm app dùng: 17 mã của OPEN-EDU + 8 mã đề xuất + mã giáo viên tạo. Chỉ mã origin=openedu được gửi sang hồ sơ OPEN-EDU.';
create trigger misconceptions_cap_nhat before update on hotrotoan.misconceptions for each row execute function hotrotoan.cham_cap_nhat();

-- ---------------------------------------------------------------------------------
-- 3. Ngân hàng tình huống sai + chuỗi hỗ trợ 4 bước
-- ---------------------------------------------------------------------------------
create table hotrotoan.import_batches (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('situations', 'questions', 'real_errors')),
  file_name     text not null,
  uploaded_by   uuid not null references v2.profiles(id) on delete cascade,
  row_count     int not null default 0,
  ok_count      int not null default 0,
  warning_count int not null default 0,
  report        jsonb not null default '{}'::jsonb,  -- bảng cảnh báo theo số dòng Excel
  created_at    timestamptz not null default now()
);
comment on table hotrotoan.import_batches is 'Mỗi lần giáo viên nạp file mẫu Excel (đã kiểm tra không còn lỗi)';

create table hotrotoan.situations (
  id                uuid primary key default gen_random_uuid(),
  misconception_code text not null references hotrotoan.misconceptions(code) on update cascade,
  skill_code        text not null references v2.skills(code),
  root_skill        text references v2.skills(code),
  lesson_id         smallint references hotrotoan.kntt_lessons(id),
  problem_kind      text,                     -- dạng bài máy (ps_cong_tru…) hoặc 'khac'
  example           text not null,
  example_key       text generated always as (md5(lower(btrim(example)))) stored,
  correct_answer    text not null,
  wrong_answers     text[] not null check (cardinality(wrong_answers) >= 1),
  signs             text,                     -- dấu hiệu nhận biết
  discriminating_q  text,                     -- câu hỏi phân biệt
  kid_hint          text not null check (char_length(kid_hint) <= 150),
  teacher_tip       text,
  source            text,
  author_name       text,                     -- tên giáo viên soạn (không phải học sinh)
  note              text,
  status            text not null default 'pending' check (status in ('pending', 'approved', 'retired')),
  created_by        uuid references v2.profiles(id) on delete set null,
  approved_by       uuid references v2.profiles(id) on delete set null,
  approved_at       timestamptz,
  import_batch_id   uuid references hotrotoan.import_batches(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (misconception_code, example_key)   -- nạp lại cùng mã + cùng ví dụ thì cập nhật
);
create index situations_ma on hotrotoan.situations (misconception_code) where status = 'approved';
create trigger situations_cap_nhat before update on hotrotoan.situations for each row execute function hotrotoan.cham_cap_nhat();

create table hotrotoan.situation_supports (
  situation_id uuid not null references hotrotoan.situations(id) on delete cascade,
  step         smallint not null check (step between 1 and 4), -- 1 nhắc lại · 2 đồ dùng/hình vẽ · 3 làm mẫu · 4 tự làm
  content      text not null,
  manipulative text,                                            -- tên đồ dùng ảo
  primary key (situation_id, step)
);

-- ---------------------------------------------------------------------------------
-- 4. Câu hỏi: phần học sinh thấy (items) tách khỏi đáp án (item_keys, item_distractors)
-- ---------------------------------------------------------------------------------
create table hotrotoan.items (
  id              text primary key check (id ~ '^[A-Z0-9][A-Z0-9-]{2,59}$'), -- mã câu, vd STP-SS-1
  skill_code      text not null references v2.skills(code),
  lesson_id       smallint references hotrotoan.kntt_lessons(id),
  level           smallint not null check (level between 1 and 3),           -- Mức 1-2-3 (TT 27/2020)
  representation  text not null default 'ki-hieu' check (representation in ('cu-the', 'hinh-anh', 'ki-hieu')), -- bậc biểu diễn CRA
  purpose         text not null default 'practice' check (purpose in ('screening', 'practice', 'check', 'challenge')),
  kind            text not null check (kind in ('fill', 'mcq', 'compare', 'order')),
  stem            text not null,
  unit            text,
  options         jsonb,                     -- phương án trắc nghiệm / các số cần xếp (không kèm đáp án)
  status          text not null default 'pending' check (status in ('pending', 'approved', 'retired')),
  note            text,
  created_by      uuid references v2.profiles(id) on delete set null,
  approved_by     uuid references v2.profiles(id) on delete set null,
  approved_at     timestamptz,
  import_batch_id uuid references hotrotoan.import_batches(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index items_ki_nang on hotrotoan.items (skill_code, level) where status = 'approved';
create trigger items_cap_nhat before update on hotrotoan.items for each row execute function hotrotoan.cham_cap_nhat();

create table hotrotoan.item_keys (
  item_id        text primary key references hotrotoan.items(id) on delete cascade,
  correct_answer text not null,
  engine_kind    text,                       -- dạng bài máy, null nếu câu không có
  engine_params  jsonb,                      -- tham số máy đã đọc (vd {"a":1,"b":2,...})
  openedu_type   text,                       -- SHORT_ANSWER / MCQ / ORDERING
  openedu_key    jsonb                       -- key.accepted / key.correct / key.misconceptions (chỉ mã có trên OPEN-EDU)
);
comment on table hotrotoan.item_keys is 'Đáp án — học sinh không đọc được (RLS). Edge Function chấm bài dùng khóa service_role.';

create table hotrotoan.item_distractors (
  item_id            text not null references hotrotoan.items(id) on delete cascade,
  answer             text not null,          -- như học sinh viết, vd "0,9"
  answer_norm        text not null,          -- đã chuẩn hóa như OPEN-EDU normalizeAnswer, vd "0.9"
  misconception_code text not null references hotrotoan.misconceptions(code) on update cascade,
  also_codes         text[] not null default '{}',
  source             text not null check (source in ('engine', 'teacher')),
  note               text,                   -- học sinh đã làm gì
  primary key (item_id, answer_norm)
);
create index item_distractors_ma on hotrotoan.item_distractors (misconception_code);

-- ---------------------------------------------------------------------------------
-- 5. Sổ lỗi sai thực tế + đáp án sai chưa khớp
-- ---------------------------------------------------------------------------------
create table hotrotoan.real_error_logs (
  id              uuid primary key default gen_random_uuid(),
  observed_on     date not null check (observed_on <= current_date),
  class_id        text not null references v2.classes(id) on delete cascade,
  item_id         text references hotrotoan.items(id) on delete set null,
  skill_code      text references v2.skills(code),
  problem         text not null,
  correct_answer  text not null,
  student_answer  text not null,
  student_count   smallint not null check (student_count between 1 and 60), -- KHÔNG lưu tên, chỉ số lượng
  explanation     text,
  guessed_code    text references hotrotoan.misconceptions(code) on update cascade,
  status          text not null default 'new' check (status in ('new', 'grouped', 'converted', 'dismissed')),
  situation_id    uuid references hotrotoan.situations(id) on delete set null, -- khi đã chuyển thành tình huống
  logged_by       uuid references v2.profiles(id) on delete set null,
  import_batch_id uuid references hotrotoan.import_batches(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index real_error_logs_lop on hotrotoan.real_error_logs (class_id, status);

create table hotrotoan.unmatched_answers (
  id            uuid primary key default gen_random_uuid(),
  item_id       text not null references hotrotoan.items(id) on delete cascade,
  class_id      text references v2.classes(id) on delete cascade,
  answer_norm   text not null,
  answer_sample text not null,
  times         int not null default 1,
  first_seen    timestamptz not null default now(),
  last_seen     timestamptz not null default now(),
  status        text not null default 'new' check (status in ('new', 'resolved', 'dismissed')),
  resolved_code text references hotrotoan.misconceptions(code) on update cascade
);
create unique index unmatched_answers_duy_nhat on hotrotoan.unmatched_answers (item_id, coalesce(class_id, ''), answer_norm);
comment on table hotrotoan.unmatched_answers is 'Đáp án sai chưa khớp quy tắc nào — Edge Function gom, giáo viên đặt mã sau';

-- ---------------------------------------------------------------------------------
-- 6. Linh vật nhà toán học
-- ---------------------------------------------------------------------------------
create table hotrotoan.mascots (
  id             text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name           text not null,
  years          text not null,
  origin         text,
  topics         text[] not null default '{}', -- tiền tố mã kĩ năng gắn với nhân vật, vd {T5.STP}
  highlight      text not null,                 -- Điểm nổi bật
  path_to_fame   text not null,                 -- Con đường trở thành người nổi tiếng
  contribution   text not null,                 -- Đóng góp lớn
  folk_tale      text,                          -- "Chuyện kể" (giai thoại, ghi rõ là chuyện kể)
  lesson_for_kid text not null,                 -- Bài học cho em
  mini_challenge text,                          -- Thử thách nhỏ
  art_url        text,
  sort_order     smallint not null default 0,
  status         text not null default 'pending' check (status in ('pending', 'approved', 'retired')),
  updated_at     timestamptz not null default now()
);
create trigger mascots_cap_nhat before update on hotrotoan.mascots for each row execute function hotrotoan.cham_cap_nhat();

create table hotrotoan.mascot_sources (     -- nguồn tư liệu: chỉ giáo viên thấy
  mascot_id text primary key references hotrotoan.mascots(id) on delete cascade,
  source    text not null
);

create table hotrotoan.mascot_stories (      -- mẩu chuyện mở thêm khi em lên bậc ở chủ đề của nhân vật
  mascot_id   text not null references hotrotoan.mascots(id) on delete cascade,
  seq         smallint not null check (seq between 1 and 20),
  story       text not null,
  is_folk_tale boolean not null default false,
  primary key (mascot_id, seq)
);

create table hotrotoan.student_mascots (
  student_id uuid primary key references v2.profiles(id) on delete cascade,
  mascot_id  text not null references hotrotoan.mascots(id),
  chosen_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------
-- 7. Học tập: phiên, câu trả lời, trạng thái kĩ năng (chỉ Edge Function ghi)
-- ---------------------------------------------------------------------------------
create table hotrotoan.sessions (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references v2.profiles(id) on delete cascade,
  class_id   text references v2.classes(id) on delete set null,
  kind       text not null check (kind in ('screening', 'daily', 'remedial', 'challenge', 'small_group')),
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  mascot_id  text references hotrotoan.mascots(id)
);
create index sessions_hs on hotrotoan.sessions (student_id, started_at desc);

create table hotrotoan.attempts (
  id                  uuid primary key default gen_random_uuid(),
  session_id          uuid not null references hotrotoan.sessions(id) on delete cascade,
  student_id          uuid not null references v2.profiles(id) on delete cascade,
  item_id             text not null references hotrotoan.items(id),
  answer              text not null,
  answer_norm         text not null,
  correct             boolean not null,
  misconception_codes text[] not null default '{}',
  situation_id        uuid references hotrotoan.situations(id) on delete set null,
  hints_used          smallint not null default 0,
  support_step        smallint check (support_step between 1 and 4),
  duration_ms         int check (duration_ms >= 0),
  client_event_id     text not null check (char_length(client_event_id) between 8 and 64),
  created_at          timestamptz not null default now(),
  unique (student_id, client_event_id)        -- gửi lại không tạo bản trùng (giống OPEN-EDU)
);
create index attempts_hs on hotrotoan.attempts (student_id, created_at desc);
create index attempts_cau on hotrotoan.attempts (item_id);

create table hotrotoan.skill_states (
  student_id          uuid not null references v2.profiles(id) on delete cascade,
  skill_code          text not null references v2.skills(code),
  state               text not null default 'chua-hoc' check (state in ('chua-hoc', 'dang-hoc', 'can-on', 'vung')), -- cùng 4 mức với OPEN-EDU
  p                   numeric(4, 3) not null default 0 check (p between 0 and 1),
  attempts            int not null default 0,
  last_misconceptions text[] not null default '{}',
  next_review_at      timestamptz,
  updated_at          timestamptz not null default now(),
  primary key (student_id, skill_code)
);
comment on table hotrotoan.skill_states is 'Trạng thái trong app (để chọn nhiệm vụ). Mức thạo chính thức vẫn do OPEN-EDU tính.';

-- ---------------------------------------------------------------------------------
-- 8. Lớp học: bài lớp đang học, nhóm, bài giao
-- ---------------------------------------------------------------------------------
create table hotrotoan.class_focus (
  class_id    text primary key references v2.classes(id) on delete cascade,
  lesson_id   smallint references hotrotoan.kntt_lessons(id),
  skill_codes text[] not null default '{}',   -- "tuần này lớp học bài gì" — đường ray bài trên lớp
  from_date   date,
  to_date     date,
  updated_by  uuid references v2.profiles(id) on delete set null,
  updated_at  timestamptz not null default now()
);

create table hotrotoan.groups (
  id                 uuid primary key default gen_random_uuid(),
  class_id           text not null references v2.classes(id) on delete cascade,
  name               text not null,           -- tên trung tính, vd "Nhóm Stevin"; không dán nhãn "yếu"
  purpose            text not null check (purpose in ('remedial', 'extension', 'station')),
  misconception_code text references hotrotoan.misconceptions(code) on update cascade,
  skill_code         text references v2.skills(code),
  archived           boolean not null default false,
  created_by         uuid references v2.profiles(id) on delete set null,
  created_at         timestamptz not null default now()
);
create table hotrotoan.group_members (
  group_id   uuid not null references hotrotoan.groups(id) on delete cascade,
  student_id uuid not null references v2.profiles(id) on delete cascade,
  primary key (group_id, student_id)
);

create table hotrotoan.assignments (
  id            uuid primary key default gen_random_uuid(),
  class_id      text not null references v2.classes(id) on delete cascade,
  group_id      uuid references hotrotoan.groups(id) on delete set null,
  student_ids   uuid[] not null default '{}',  -- rỗng = cả lớp (hoặc cả nhóm nếu có group_id)
  title         text not null,
  kind          text not null check (kind in ('screening', 'practice', 'remedial', 'challenge')),
  item_ids      text[] not null default '{}',
  situation_ids uuid[] not null default '{}',
  due_on        date,
  created_by    uuid references v2.profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index assignments_lop on hotrotoan.assignments (class_id, created_at desc);

-- ---------------------------------------------------------------------------------
-- 9. Cài đặt + công tắc ghi hồ sơ OPEN-EDU (3 tầng: trường, lớp, phụ huynh/học sinh)
-- ---------------------------------------------------------------------------------
create table hotrotoan.settings (
  scope        text not null check (scope in ('school', 'class', 'student')),
  scope_id     text not null,                 -- 'school' | mã lớp | mã học sinh
  write_level1 boolean,                       -- null = theo tầng trên. Mặc định cả trường: bật
  write_level2 boolean,
  parent_view  boolean,
  mastery      jsonb,                         -- ngưỡng vững, lịch ôn (null = theo OPEN-EDU)
  updated_by   uuid references v2.profiles(id) on delete set null,
  updated_at   timestamptz not null default now(),
  primary key (scope, scope_id),
  check (scope <> 'school' or scope_id = 'school')
);
create trigger settings_cap_nhat before update on hotrotoan.settings for each row execute function hotrotoan.cham_cap_nhat();

create type hotrotoan.cong_tac as (ghi_muc_1 boolean, ghi_muc_2 boolean, phu_huynh_xem boolean);

-- Công tắc hiệu lực cho một học sinh: tầng nào TẮT là tắt (AND), không ghi gì thì mặc định BẬT.
create or replace function hotrotoan.cong_tac_cua(p_student uuid) returns hotrotoan.cong_tac
language sql stable security definer set search_path = '' as $$
  select row(
    coalesce(bool_and(s.write_level1), true),
    coalesce(bool_and(s.write_level2), true),
    coalesce(bool_and(s.parent_view), true)
  )::hotrotoan.cong_tac
  from hotrotoan.settings s
  where (s.scope = 'school' and s.scope_id = 'school')
     or (s.scope = 'class' and s.scope_id in (select v2.class_ids_of(p_student)))
     or (s.scope = 'student' and s.scope_id = p_student::text)
$$;

create or replace function hotrotoan.xem_duoc_hs(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_student = auth.uid()
      or v2.is_teacher_of_student(p_student)
      or (v2.is_guardian_of(p_student) and (hotrotoan.cong_tac_cua(p_student)).phu_huynh_xem)
$$;

-- ---------------------------------------------------------------------------------
-- 10. Hàng đợi gửi sang OPEN-EDU, yêu cầu AI
-- ---------------------------------------------------------------------------------
create table hotrotoan.profile_sync (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references v2.profiles(id) on delete cascade,
  attempt_id  uuid references hotrotoan.attempts(id) on delete set null,
  session_id  uuid references hotrotoan.sessions(id) on delete set null,
  level       smallint not null check (level in (1, 2)),  -- 1 hoạt động (record_external_activity) · 2 bằng chứng mức thạo (external-mastery)
  action      text not null default 'send' check (action in ('send', 'remove')),
  status      text not null default 'queued' check (status in ('queued', 'sent', 'skipped', 'failed')),
  openedu_ref text,                            -- client_event_id đã gửi, để gỡ đúng bản ghi
  error       text,
  tries       smallint not null default 0,
  created_at  timestamptz not null default now(),
  sent_at     timestamptz
);
create index profile_sync_cho on hotrotoan.profile_sync (status, created_at) where status in ('queued', 'failed');

create table hotrotoan.ai_jobs (
  id           uuid primary key default gen_random_uuid(),
  requested_by uuid not null references v2.profiles(id) on delete cascade,
  kind         text not null check (kind in ('draft_situation', 'draft_items', 'draft_supports', 'explain_error_group')),
  input        jsonb not null,                -- KHÔNG chứa tên, mã học sinh (Edge Function lọc lại)
  output       jsonb,
  provider     text check (provider in ('gemini', 'openrouter')),
  model        text,
  status       text not null default 'queued' check (status in ('queued', 'done', 'failed')),
  error        text,
  created_at   timestamptz not null default now(),
  finished_at  timestamptz
);

-- =================================================================================
-- RLS
-- =================================================================================
alter table hotrotoan.reviewers          enable row level security;
alter table hotrotoan.kntt_lessons       enable row level security;
alter table hotrotoan.misconceptions     enable row level security;
alter table hotrotoan.import_batches     enable row level security;
alter table hotrotoan.situations         enable row level security;
alter table hotrotoan.situation_supports enable row level security;
alter table hotrotoan.items              enable row level security;
alter table hotrotoan.item_keys          enable row level security;
alter table hotrotoan.item_distractors   enable row level security;
alter table hotrotoan.real_error_logs    enable row level security;
alter table hotrotoan.unmatched_answers  enable row level security;
alter table hotrotoan.mascots            enable row level security;
alter table hotrotoan.mascot_sources     enable row level security;
alter table hotrotoan.mascot_stories     enable row level security;
alter table hotrotoan.student_mascots    enable row level security;
alter table hotrotoan.sessions           enable row level security;
alter table hotrotoan.attempts           enable row level security;
alter table hotrotoan.skill_states       enable row level security;
alter table hotrotoan.class_focus        enable row level security;
alter table hotrotoan.groups             enable row level security;
alter table hotrotoan.group_members      enable row level security;
alter table hotrotoan.assignments        enable row level security;
alter table hotrotoan.settings           enable row level security;
alter table hotrotoan.profile_sync       enable row level security;
alter table hotrotoan.ai_jobs            enable row level security;

-- Người duyệt
create policy reviewers_doc on hotrotoan.reviewers for select to authenticated using (v2.is_staff());
create policy reviewers_ghi on hotrotoan.reviewers for all to authenticated using (v2.is_admin()) with check (v2.is_admin());

-- Danh mục bài: mọi người đã đăng nhập đọc; người duyệt sửa
create policy kntt_doc on hotrotoan.kntt_lessons for select to authenticated using (true);
create policy kntt_ghi on hotrotoan.kntt_lessons for all to authenticated using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());

-- Mã sai lầm: mọi người đọc mã đã duyệt (cần kid_hint); giáo viên thấy cả mã chờ duyệt
create policy ma_doc on hotrotoan.misconceptions for select to authenticated
  using (review_status = 'approved' or v2.is_staff());
create policy ma_sua on hotrotoan.misconceptions for update to authenticated
  using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());

-- Lô nạp: người nạp và người duyệt xem
create policy lo_doc on hotrotoan.import_batches for select to authenticated
  using (uploaded_by = auth.uid() or hotrotoan.la_nguoi_duyet());

-- Tình huống: chỉ giáo viên đọc (có đáp án sai, dấu hiệu); học sinh nhận hỗ trợ qua Edge Function chấm bài
create policy th_doc on hotrotoan.situations for select to authenticated using (v2.is_staff());
create policy th_sua on hotrotoan.situations for update to authenticated
  using (hotrotoan.la_nguoi_duyet() or (created_by = auth.uid() and status = 'pending'))
  with check (hotrotoan.la_nguoi_duyet() or (created_by = auth.uid() and status = 'pending'));
-- 4 bước hỗ trợ: học sinh đọc được của tình huống ĐÃ DUYỆT (không chứa đáp án của câu đang làm).
-- Hàm security definer vì học sinh không có quyền đọc bảng situations.
create or replace function hotrotoan.tinh_huong_da_duyet(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from hotrotoan.situations s where s.id = p_id and s.status = 'approved')
$$;
create policy ht_doc on hotrotoan.situation_supports for select to authenticated
  using (v2.is_staff() or hotrotoan.tinh_huong_da_duyet(situation_id));
create policy ht_sua on hotrotoan.situation_supports for all to authenticated
  using (exists (select 1 from hotrotoan.situations s where s.id = situation_id and (hotrotoan.la_nguoi_duyet() or (s.created_by = auth.uid() and s.status = 'pending'))))
  with check (exists (select 1 from hotrotoan.situations s where s.id = situation_id and (hotrotoan.la_nguoi_duyet() or (s.created_by = auth.uid() and s.status = 'pending'))));

-- Câu hỏi: học sinh đọc câu đã duyệt (không có đáp án); giáo viên đọc tất cả
create policy cau_doc on hotrotoan.items for select to authenticated using (status = 'approved' or v2.is_staff());
create policy cau_sua on hotrotoan.items for update to authenticated
  using (hotrotoan.la_nguoi_duyet() or (created_by = auth.uid() and status = 'pending'))
  with check (hotrotoan.la_nguoi_duyet() or (created_by = auth.uid() and status = 'pending'));
create policy dapan_doc on hotrotoan.item_keys for select to authenticated using (v2.is_staff());
create policy dapansai_doc on hotrotoan.item_distractors for select to authenticated using (v2.is_staff());

-- Sổ lỗi sai thực tế: giáo viên của lớp; người duyệt xem toàn trường
create policy loi_doc on hotrotoan.real_error_logs for select to authenticated
  using (v2.is_teacher_of_class(class_id) or hotrotoan.la_nguoi_duyet());
create policy loi_them on hotrotoan.real_error_logs for insert to authenticated
  with check (v2.is_teacher_of_class(class_id) and logged_by = auth.uid());
create policy loi_sua on hotrotoan.real_error_logs for update to authenticated
  using (v2.is_teacher_of_class(class_id) or hotrotoan.la_nguoi_duyet())
  with check (v2.is_teacher_of_class(class_id) or hotrotoan.la_nguoi_duyet());
create policy chuakhop_doc on hotrotoan.unmatched_answers for select to authenticated
  using ((class_id is not null and v2.is_teacher_of_class(class_id)) or hotrotoan.la_nguoi_duyet());
create policy chuakhop_sua on hotrotoan.unmatched_answers for update to authenticated
  using ((class_id is not null and v2.is_teacher_of_class(class_id)) or hotrotoan.la_nguoi_duyet())
  with check ((class_id is not null and v2.is_teacher_of_class(class_id)) or hotrotoan.la_nguoi_duyet());

-- Linh vật: mọi người đọc thẻ đã duyệt; nguồn chỉ giáo viên; người duyệt sửa
create policy lv_doc on hotrotoan.mascots for select to authenticated using (status = 'approved' or v2.is_staff());
create policy lv_ghi on hotrotoan.mascots for all to authenticated using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());
create policy lvnguon_doc on hotrotoan.mascot_sources for select to authenticated using (v2.is_staff());
create policy lvnguon_ghi on hotrotoan.mascot_sources for all to authenticated using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());
create policy lvtruyen_doc on hotrotoan.mascot_stories for select to authenticated
  using (v2.is_staff() or exists (select 1 from hotrotoan.mascots m where m.id = mascot_id and m.status = 'approved'));
create policy lvtruyen_ghi on hotrotoan.mascot_stories for all to authenticated using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());
-- Em tự chọn bạn đồng hành
create policy chon_lv_doc on hotrotoan.student_mascots for select to authenticated using (hotrotoan.xem_duoc_hs(student_id));
create policy chon_lv_them on hotrotoan.student_mascots for insert to authenticated with check (student_id = auth.uid());
create policy chon_lv_sua on hotrotoan.student_mascots for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());

-- Kết quả học tập: chỉ ĐỌC (em, giáo viên của em, phụ huynh nếu công tắc cho xem). Ghi: Edge Function.
create policy phien_doc on hotrotoan.sessions for select to authenticated using (hotrotoan.xem_duoc_hs(student_id));
create policy traloi_doc on hotrotoan.attempts for select to authenticated using (hotrotoan.xem_duoc_hs(student_id));
create policy kinang_doc on hotrotoan.skill_states for select to authenticated using (hotrotoan.xem_duoc_hs(student_id));

-- Lớp học
create policy trongtam_doc on hotrotoan.class_focus for select to authenticated
  using (v2.is_teacher_of_class(class_id) or v2.is_member_of_class(class_id));
create policy trongtam_ghi on hotrotoan.class_focus for all to authenticated
  using (v2.is_teacher_of_class(class_id)) with check (v2.is_teacher_of_class(class_id));
create policy nhom_gv on hotrotoan.groups for all to authenticated
  using (v2.is_teacher_of_class(class_id)) with check (v2.is_teacher_of_class(class_id));
create policy tvnhom_gv on hotrotoan.group_members for all to authenticated
  using (exists (select 1 from hotrotoan.groups g where g.id = group_id and v2.is_teacher_of_class(g.class_id)))
  with check (exists (select 1 from hotrotoan.groups g where g.id = group_id and v2.is_teacher_of_class(g.class_id)));
-- (Học sinh không đọc bảng nhóm: tránh dán nhãn. Em chỉ thấy bài được giao.)
create policy giaobai_gv on hotrotoan.assignments for all to authenticated
  using (v2.is_teacher_of_class(class_id)) with check (v2.is_teacher_of_class(class_id));
create or replace function hotrotoan.toi_o_nhom(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from hotrotoan.group_members m where m.group_id = p_group and m.student_id = auth.uid())
$$;
create policy giaobai_hs on hotrotoan.assignments for select to authenticated
  using (v2.is_member_of_class(class_id) and (
    auth.uid() = any (student_ids)
    or (group_id is not null and hotrotoan.toi_o_nhom(group_id))
    or (group_id is null and cardinality(student_ids) = 0)));

-- Cài đặt / công tắc
create policy caidat_doc on hotrotoan.settings for select to authenticated using (
  scope = 'school'
  or (scope = 'class' and (v2.is_teacher_of_class(scope_id) or v2.is_member_of_class(scope_id)))
  or (scope = 'student' and hotrotoan.xem_duoc_hs(scope_id::uuid))
  or v2.is_admin());
create policy caidat_ghi on hotrotoan.settings for all to authenticated using (
  (scope = 'school' and v2.is_admin())
  or (scope = 'class' and v2.is_teacher_of_class(scope_id))
  or (scope = 'student' and (v2.is_guardian_of(scope_id::uuid) or v2.is_teacher_of_student(scope_id::uuid)))
) with check (
  (scope = 'school' and v2.is_admin())
  or (scope = 'class' and v2.is_teacher_of_class(scope_id))
  or (scope = 'student' and (v2.is_guardian_of(scope_id::uuid) or v2.is_teacher_of_student(scope_id::uuid))));

-- Hàng đợi gửi OPEN-EDU: giáo viên của em xem trạng thái
create policy dongbo_doc on hotrotoan.profile_sync for select to authenticated using (v2.is_teacher_of_student(student_id));

-- AI: giáo viên tạo và đọc yêu cầu của mình
create policy ai_doc on hotrotoan.ai_jobs for select to authenticated using (requested_by = auth.uid() or v2.is_admin());
create policy ai_them on hotrotoan.ai_jobs for insert to authenticated
  with check (requested_by = auth.uid() and v2.is_staff() and status = 'queued' and output is null);

-- =================================================================================
-- HÀM (RPC) — nạp file mẫu, duyệt, gỡ kết quả khỏi hồ sơ
-- Trình duyệt đã kiểm tra file bằng engine/nap-mau.ts; các hàm dưới đây kiểm tra lại quyền
-- và ràng buộc dữ liệu, rồi ghi mọi dòng ở trạng thái "chờ duyệt".
-- =================================================================================

-- Nạp tình huống sai. p_rows: mảng TinhHuongNap (engine/nap-mau.ts)
create or replace function hotrotoan.nap_tinh_huong(p_file text, p_rows jsonb, p_report jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_batch uuid;
  r jsonb;
  v_id uuid;
  v_new int := 0;
  v_upd int := 0;
  v_codes int := 0;
begin
  if not v2.is_staff() then raise exception 'Chỉ thầy/cô mới nạp được.' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'File không có dòng nào để nạp.' using errcode = '22023'; end if;
  if jsonb_array_length(p_rows) > 500 then raise exception 'Mỗi lần nạp tối đa 500 dòng.' using errcode = '22023'; end if;

  insert into hotrotoan.import_batches (kind, file_name, uploaded_by, row_count, ok_count, warning_count, report)
  values ('situations', left(p_file, 200), auth.uid(), jsonb_array_length(p_rows), jsonb_array_length(p_rows),
          coalesce(jsonb_array_length(p_report -> 'canhBao'), 0), p_report)
  returning id into v_batch;

  for r in select * from jsonb_array_elements(p_rows) loop
    v_id := null;
    -- mã mới: thêm vào danh mục ở trạng thái chờ duyệt
    if not exists (select 1 from hotrotoan.misconceptions m where m.code = upper(r ->> 'ma')) then
      insert into hotrotoan.misconceptions (code, origin, name, description, kid_hint, skill_code, root_skill, review_status, created_by)
      values (upper(r ->> 'ma'), 'school', r ->> 'ten', r ->> 'moTa', r ->> 'goiYHS', r ->> 'kiNang', nullif(r ->> 'kiNangGoc', ''), 'pending', auth.uid());
      v_codes := v_codes + 1;
    end if;

    insert into hotrotoan.situations as s (misconception_code, skill_code, root_skill, lesson_id, problem_kind, example, correct_answer,
      wrong_answers, signs, discriminating_q, kid_hint, teacher_tip, source, author_name, note, status, created_by, import_batch_id)
    values (upper(r ->> 'ma'), r ->> 'kiNang', nullif(r ->> 'kiNangGoc', ''),
      nullif(substring(coalesce(r ->> 'bai', '') from '\d+'), '')::smallint,
      nullif(r ->> 'dang', ''), r ->> 'viDu', r ->> 'dapAnDung',
      array(select jsonb_array_elements_text(r -> 'dapAnSai')),
      r ->> 'dauHieu', r ->> 'cauPhanBiet', r ->> 'goiYHS', r ->> 'goiYGV', r ->> 'nguon', r ->> 'nguoiSoan', r ->> 'ghiChu',
      'pending', auth.uid(), v_batch)
    on conflict (misconception_code, example_key) do update set
      skill_code = excluded.skill_code, root_skill = excluded.root_skill, lesson_id = excluded.lesson_id,
      problem_kind = excluded.problem_kind, correct_answer = excluded.correct_answer, wrong_answers = excluded.wrong_answers,
      signs = excluded.signs, discriminating_q = excluded.discriminating_q, kid_hint = excluded.kid_hint,
      teacher_tip = excluded.teacher_tip, source = excluded.source, author_name = excluded.author_name, note = excluded.note,
      status = 'pending', approved_by = null, approved_at = null, import_batch_id = excluded.import_batch_id
    where s.created_by = auth.uid() or hotrotoan.la_nguoi_duyet()
    returning id into v_id;

    if v_id is null then
      raise exception 'Tình huống "%" (mã %) do thầy/cô khác soạn — chỉ người duyệt được sửa.', r ->> 'viDu', r ->> 'ma' using errcode = '42501';
    end if;
    if exists (select 1 from hotrotoan.situation_supports where situation_id = v_id) then v_upd := v_upd + 1; else v_new := v_new + 1; end if;

    delete from hotrotoan.situation_supports where situation_id = v_id;
    insert into hotrotoan.situation_supports (situation_id, step, content, manipulative)
    select v_id, (b ->> 'thuTu')::smallint, b ->> 'noiDung', nullif(b ->> 'doDung', '')
    from jsonb_array_elements(r -> 'buoc') b;
  end loop;

  return jsonb_build_object('lo', v_batch, 'moi', v_new, 'capNhat', v_upd, 'maMoi', v_codes);
end $$;

-- Nạp câu hỏi. p_rows: mảng CauHoiNap (đã kèm đáp án sai máy đoán + gói OPEN-EDU)
create or replace function hotrotoan.nap_cau_hoi(p_file text, p_rows jsonb, p_report jsonb default '{}'::jsonb, p_muc_dich text default 'practice')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_batch uuid;
  r jsonb;
  v_kind text;
  v_n int := 0;
begin
  if not v2.is_staff() then raise exception 'Chỉ thầy/cô mới nạp được.' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'File không có dòng nào để nạp.' using errcode = '22023'; end if;
  if jsonb_array_length(p_rows) > 500 then raise exception 'Mỗi lần nạp tối đa 500 dòng.' using errcode = '22023'; end if;

  insert into hotrotoan.import_batches (kind, file_name, uploaded_by, row_count, ok_count, warning_count, report)
  values ('questions', left(p_file, 200), auth.uid(), jsonb_array_length(p_rows), jsonb_array_length(p_rows),
          coalesce(jsonb_array_length(p_report -> 'canhBao'), 0), p_report)
  returning id into v_batch;

  for r in select * from jsonb_array_elements(p_rows) loop
    v_kind := case r ->> 'kieu' when 'Trắc nghiệm' then 'mcq' when 'Điền dấu' then 'compare' when 'Sắp xếp' then 'order' else 'fill' end;
    if exists (select 1 from hotrotoan.items i where i.id = upper(r ->> 'ma') and i.created_by is distinct from auth.uid())
       and not hotrotoan.la_nguoi_duyet() then
      raise exception 'Mã câu % đã có và do thầy/cô khác soạn — hãy đổi mã câu.', r ->> 'ma' using errcode = '42501';
    end if;

    insert into hotrotoan.items as i (id, skill_code, lesson_id, level, purpose, kind, stem, unit, options, status, note, created_by, import_batch_id)
    values (upper(r ->> 'ma'), r ->> 'kiNang', nullif(substring(coalesce(r ->> 'bai', '') from '\d+'), '')::smallint,
      (r ->> 'muc')::smallint, p_muc_dich, v_kind, r ->> 'deBai', nullif(r ->> 'donVi', ''),
      -- chỉ giữ id + chữ của phương án; bỏ dấu mã sai lầm để học sinh không suy ra đáp án
      (select jsonb_agg(jsonb_build_object('id', o ->> 'id', 'text', o ->> 'text'))
         from jsonb_array_elements(coalesce(r #> '{openEdu,payload,options}', '[]'::jsonb)) o),
      'pending', r ->> 'ghiChu', auth.uid(), v_batch)
    on conflict (id) do update set
      skill_code = excluded.skill_code, lesson_id = excluded.lesson_id, level = excluded.level, purpose = excluded.purpose,
      kind = excluded.kind, stem = excluded.stem, unit = excluded.unit, options = excluded.options, note = excluded.note,
      status = 'pending', approved_by = null, approved_at = null, import_batch_id = excluded.import_batch_id;

    insert into hotrotoan.item_keys (item_id, correct_answer, engine_kind, engine_params, openedu_type, openedu_key)
    values (upper(r ->> 'ma'), r ->> 'dapAnDung', r #>> '{may,dang}', r -> 'may', r #>> '{openEdu,type}', r #> '{openEdu,key}')
    on conflict (item_id) do update set correct_answer = excluded.correct_answer, engine_kind = excluded.engine_kind,
      engine_params = excluded.engine_params, openedu_type = excluded.openedu_type, openedu_key = excluded.openedu_key;

    delete from hotrotoan.item_distractors where item_id = upper(r ->> 'ma');
    insert into hotrotoan.item_distractors (item_id, answer, answer_norm, misconception_code, source, note)
    select upper(r ->> 'ma'), d ->> 'dapAn', d ->> 'dapAnChuan', upper(d ->> 'ma'),
           case d ->> 'nguon' when 'may' then 'engine' else 'teacher' end, nullif(d ->> 'ghiChu', '')
    from jsonb_array_elements(r -> 'dapAnSai') d
    where exists (select 1 from hotrotoan.misconceptions m where m.code = upper(d ->> 'ma'))
    on conflict (item_id, answer_norm) do nothing;
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('lo', v_batch, 'soCau', v_n);
end $$;

-- Nạp sổ lỗi sai thực tế. Lớp ghi bằng tên (vd 5A2) → tìm mã lớp; thầy/cô phải dạy lớp đó.
create or replace function hotrotoan.nap_loi_thuc_te(p_file text, p_rows jsonb, p_report jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_batch uuid;
  r jsonb;
  v_class text;
  v_n int := 0;
begin
  if not v2.is_staff() then raise exception 'Chỉ thầy/cô mới nạp được.' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'File không có dòng nào để nạp.' using errcode = '22023'; end if;

  insert into hotrotoan.import_batches (kind, file_name, uploaded_by, row_count, ok_count, warning_count, report)
  values ('real_errors', left(p_file, 200), auth.uid(), jsonb_array_length(p_rows), jsonb_array_length(p_rows),
          coalesce(jsonb_array_length(p_report -> 'canhBao'), 0), p_report)
  returning id into v_batch;

  for r in select * from jsonb_array_elements(p_rows) loop
    select c.id into v_class from v2.classes c
    where upper(c.name) = upper(btrim(r ->> 'lop')) and v2.is_teacher_of_class(c.id)
    order by c.academic_year desc nulls last limit 1;
    if v_class is null then
      raise exception 'Dòng %: không tìm thấy lớp "%" trong các lớp thầy/cô dạy.', r ->> 'dong', r ->> 'lop' using errcode = '42501';
    end if;
    insert into hotrotoan.real_error_logs (observed_on, class_id, item_id, skill_code, problem, correct_answer, student_answer,
      student_count, explanation, guessed_code, logged_by, import_batch_id)
    values ((r ->> 'ngay')::date, v_class,
      (select i.id from hotrotoan.items i where i.id = upper(r ->> 'maCau')),
      nullif(r ->> 'kiNang', ''), r ->> 'deBai', r ->> 'dapAnDung', r ->> 'traLoi', (r ->> 'soHS')::smallint,
      nullif(r ->> 'giaiThich', ''),
      (select m.code from hotrotoan.misconceptions m where m.code = upper(r ->> 'maDoan')),
      auth.uid(), v_batch);
    v_n := v_n + 1;
  end loop;
  return jsonb_build_object('lo', v_batch, 'soDong', v_n);
end $$;

-- Duyệt / bỏ duyệt nội dung
create or replace function hotrotoan.duyet(p_loai text, p_ids text[], p_dong_y boolean)
returns int language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if not hotrotoan.la_nguoi_duyet() then raise exception 'Chỉ người duyệt (tổ trưởng/quản trị) mới duyệt được.' using errcode = '42501'; end if;
  if p_loai = 'situation' then
    update hotrotoan.situations set status = case when p_dong_y then 'approved' else 'retired' end,
      approved_by = case when p_dong_y then auth.uid() end, approved_at = case when p_dong_y then now() end
    where id::text = any (p_ids);
    -- duyệt tình huống của mã mới thì duyệt luôn mã đó
    if p_dong_y then
      update hotrotoan.misconceptions m set review_status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
      where m.review_status = 'pending' and m.code in (select s.misconception_code from hotrotoan.situations s where s.id::text = any (p_ids));
    end if;
  elsif p_loai = 'item' then
    update hotrotoan.items set status = case when p_dong_y then 'approved' else 'retired' end,
      approved_by = case when p_dong_y then auth.uid() end, approved_at = case when p_dong_y then now() end
    where id = any (p_ids);
  elsif p_loai = 'misconception' then
    update hotrotoan.misconceptions set review_status = case when p_dong_y then 'approved' else 'rejected' end,
      reviewed_by = auth.uid(), reviewed_at = now()
    where code = any (p_ids) and origin <> 'openedu';
  elsif p_loai = 'mascot' then
    update hotrotoan.mascots set status = case when p_dong_y then 'approved' else 'retired' end where id = any (p_ids);
  else
    raise exception 'Loại "%" không hợp lệ.', p_loai using errcode = '22023';
  end if;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Nút "Gỡ kết quả khỏi hồ sơ OPEN-EDU" (khi công tắc tắt, kết quả cũ vẫn giữ; nút này gỡ riêng)
create or replace function hotrotoan.yeu_cau_go_ket_qua(p_student uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if not (v2.is_teacher_of_student(p_student) or v2.is_guardian_of(p_student)) then
    raise exception 'Chỉ giáo viên của em hoặc phụ huynh mới gỡ được.' using errcode = '42501';
  end if;
  insert into hotrotoan.profile_sync (student_id, attempt_id, session_id, level, action, openedu_ref)
  select p.student_id, p.attempt_id, p.session_id, p.level, 'remove', p.openedu_ref
  from hotrotoan.profile_sync p
  where p.student_id = p_student and p.action = 'send' and p.status = 'sent';
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Bảng điều khiển: sai lầm nổi bật của lớp trong N ngày (chỉ đếm, không liệt kê tên ở đây)
create or replace function hotrotoan.sai_lam_cua_lop(p_class text, p_days int default 14)
returns table (misconception_code text, name text, skill_code text, so_hoc_sinh bigint, so_lan bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not v2.is_teacher_of_class(p_class) then raise exception 'Chỉ giáo viên của lớp mới xem được.' using errcode = '42501'; end if;
  return query
  select c.code, m.name, m.skill_code, count(distinct a.student_id), count(*)
  from hotrotoan.attempts a
  join hotrotoan.sessions s on s.id = a.session_id and s.class_id = p_class
  cross join lateral unnest(a.misconception_codes) as c(code)
  join hotrotoan.misconceptions m on m.code = c.code
  where a.created_at >= now() - make_interval(days => greatest(1, least(p_days, 180)))
  group by c.code, m.name, m.skill_code
  order by 4 desc, 5 desc;
end $$;

-- =================================================================================
-- QUYỀN
-- =================================================================================
revoke all on schema hotrotoan from public, anon;
grant usage on schema hotrotoan to authenticated, service_role;
grant select on all tables in schema hotrotoan to authenticated;          -- RLS lọc dòng
grant insert, update, delete on hotrotoan.reviewers, hotrotoan.kntt_lessons, hotrotoan.situation_supports,
  hotrotoan.mascots, hotrotoan.mascot_sources, hotrotoan.mascot_stories, hotrotoan.class_focus,
  hotrotoan.groups, hotrotoan.group_members, hotrotoan.assignments, hotrotoan.settings to authenticated;
grant update on hotrotoan.misconceptions, hotrotoan.situations, hotrotoan.items, hotrotoan.real_error_logs,
  hotrotoan.unmatched_answers to authenticated;
grant insert on hotrotoan.real_error_logs, hotrotoan.ai_jobs to authenticated;
grant insert, update on hotrotoan.student_mascots to authenticated;
grant all on all tables in schema hotrotoan to service_role;
revoke all on all functions in schema hotrotoan from public, anon;
grant execute on all functions in schema hotrotoan to authenticated, service_role;

commit;
