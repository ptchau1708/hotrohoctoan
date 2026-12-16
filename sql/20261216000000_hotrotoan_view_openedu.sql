-- =====================================================================================
-- App "Hỗ trợ học toán" — view CHỈ ĐỌC trên 5 bảng OPEN-EDU, đặt trong schema hotrotoan
-- ĐÃ CÀI LÊN OPEN-LMS-V2 ngày 16/12/2026 (migration 20261216082941 hotrotoan_view_openedu).
--
-- Vì sao cần: trình duyệt chỉ gọi API vào schema hotrotoan, nên app đọc danh mục kĩ năng, mã sai lầm,
-- lớp, thành viên lớp và hồ sơ của OPEN-EDU qua các view này, không cần mở schema v2.
--
-- Nguyên tắc:
--   • Không sửa bảng hay quyền nào của OPEN-EDU. Chỉ tạo view mới trong hotrotoan.
--   • security_invoker = true: view chạy bằng quyền của NGƯỜI ĐỌC, nên RLS của OPEN-EDU vẫn áp dụng
--     y nguyên (học sinh chỉ thấy lớp mình, phụ huynh thấy lớp của con, giáo viên thấy theo quy tắc OPEN-EDU).
--   • Chỉ lấy cột app cần. Hồ sơ không lấy username, settings, legacy, external_code.
--   • Chỉ cấp SELECT cho authenticated và service_role; anon không đọc được gì.
-- =====================================================================================

begin;

-- Kĩ năng môn Toán (lớp 1–5), kèm kĩ năng tiên quyết để chẩn đoán ngược.
create or replace view hotrotoan.openedu_skills with (security_invoker = true) as
  select code, grade, strand, topic, short, text, prereqs, position
  from v2.skills
  where subject = 'toan' and not coalesce(hidden, false);
comment on view hotrotoan.openedu_skills is 'Chỉ đọc: kĩ năng Toán của OPEN-EDU (v2.skills), có prereqs';

-- Mã sai lầm có sẵn trên OPEN-EDU.
create or replace view hotrotoan.openedu_misconceptions with (security_invoker = true) as
  select code, text, kid_hint, skill_code, root_skill
  from v2.misconceptions;
comment on view hotrotoan.openedu_misconceptions is 'Chỉ đọc: mã sai lầm của OPEN-EDU (v2.misconceptions)';

-- Lớp học (RLS OPEN-EDU: v2.can_see_class).
create or replace view hotrotoan.openedu_classes with (security_invoker = true) as
  select id, name, grade, teacher_id, academic_year
  from v2.classes;
comment on view hotrotoan.openedu_classes is 'Chỉ đọc: lớp của OPEN-EDU (v2.classes), theo quyền xem của OPEN-EDU';

-- Thành viên lớp.
create or replace view hotrotoan.openedu_class_members with (security_invoker = true) as
  select class_id, user_id, role, joined_at
  from v2.class_members;
comment on view hotrotoan.openedu_class_members is 'Chỉ đọc: thành viên lớp của OPEN-EDU (v2.class_members)';

-- Hồ sơ: tên, vai trò, lớp, linh vật đại diện. Không lấy tên đăng nhập và cài đặt.
create or replace view hotrotoan.openedu_profiles with (security_invoker = true) as
  select id, role, name, grade, class_id, avatar_mascot, avatar_color
  from v2.profiles;
comment on view hotrotoan.openedu_profiles is 'Chỉ đọc: hồ sơ OPEN-EDU (v2.profiles), bỏ username/settings/external_code';

-- Quyền: chỉ đọc.
revoke all on hotrotoan.openedu_skills, hotrotoan.openedu_misconceptions, hotrotoan.openedu_classes,
              hotrotoan.openedu_class_members, hotrotoan.openedu_profiles
  from public, anon, authenticated;
grant select on hotrotoan.openedu_skills, hotrotoan.openedu_misconceptions, hotrotoan.openedu_classes,
                hotrotoan.openedu_class_members, hotrotoan.openedu_profiles
  to authenticated, service_role;

commit;
