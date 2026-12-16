# Sinh migration song ngữ Anh–Việt cho schema hotrotoan (chỉ THÊM, không xoá, không sửa dữ liệu OPEN-EDU).
# Chạy: python3 tools/sinh-song-ngu-sql.py  → sql/20261213000000_hotrotoan_song_ngu.sql
import json


def q(s):
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"


def arr(xs):
    return "array[" + ", ".join(q(x) for x in xs) + "]::text[]"


tv = json.load(open("data/song-ngu/tu-vung.json", encoding="utf-8"))
ch = json.load(open("data/song-ngu/cau-hoi-en.json", encoding="utf-8"))["cau"]
gy = json.load(open("data/song-ngu/goi-y-en.json", encoding="utf-8"))["goiY"]

L = []
L.append("""-- Song ngữ Anh–Việt cho app Hỗ trợ học toán (theo Đề án 2371/QĐ-TTg). Sinh tự động bởi tools/sinh-song-ngu-sql.py.
-- Chỉ THÊM bảng/cột mới trong schema hotrotoan. Không động vào schema v2 của OPEN-EDU.
-- Mọi bản tiếng Anh ở trạng thái 'pending' (chờ giáo viên duyệt); học sinh chỉ thấy bản đã duyệt.
begin;
set local lock_timeout = '5s';

-- 1. Bảng thuật ngữ
create table hotrotoan.glossary (
  code         text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{2,39}$'),
  topic        text not null,
  skill_codes  text[] not null default '{}',   -- tiền tố mã kĩ năng, vd {T5.STP}
  term_vi      text not null,
  term_en      text not null,
  example_vi   text,
  example_en   text,
  book_check   jsonb,                          -- đối chiếu với sách tham khảo
  audio_url    text,                           -- để trống: app đọc bằng giọng đọc có sẵn của trình duyệt
  status       text not null default 'pending' check (status in ('pending', 'approved', 'retired')),
  reviewed_by  uuid references v2.profiles(id) on delete set null,
  reviewed_at  timestamptz,
  updated_at   timestamptz not null default now(),
  unique (topic, term_vi)
);
comment on table hotrotoan.glossary is 'Thuật ngữ Toán Anh–Việt. Học sinh chỉ thấy thuật ngữ đã duyệt.';
create trigger glossary_cap_nhat before update on hotrotoan.glossary for each row execute function hotrotoan.cham_cap_nhat();
alter table hotrotoan.glossary enable row level security;
create policy tv_doc on hotrotoan.glossary for select to authenticated using (status = 'approved' or v2.is_staff());
create policy tv_ghi on hotrotoan.glossary for all to authenticated using (hotrotoan.la_nguoi_duyet()) with check (hotrotoan.la_nguoi_duyet());
grant select, insert, update, delete on hotrotoan.glossary to authenticated;
grant all on hotrotoan.glossary to service_role;

-- 2. Bản tiếng Anh của câu hỏi và gợi ý
alter table hotrotoan.items
  add column stem_en text,
  add column unit_en text,
  add column en_status text not null default 'pending' check (en_status in ('pending', 'approved'));
alter table hotrotoan.misconceptions
  add column kid_hint_en text check (char_length(kid_hint_en) <= 150),
  add column en_status text not null default 'pending' check (en_status in ('pending', 'approved'));

-- 3. Chế độ song ngữ: off (tắt) · terms (thẻ thuật ngữ) · side_by_side (đề hai thứ tiếng) · english_first (tiếng Anh trước, bấm để xem tiếng Việt)
alter table hotrotoan.settings
  add column bilingual_mode text check (bilingual_mode in ('off', 'terms', 'side_by_side', 'english_first'));

-- Mức cụ thể nhất thắng: học sinh > lớp > cả trường; mặc định 'off'
create or replace function hotrotoan.che_do_song_ngu(p_student uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select s.bilingual_mode from hotrotoan.settings s where s.scope = 'student' and s.scope_id = p_student::text),
    (select s.bilingual_mode from hotrotoan.settings s where s.scope = 'class' and s.scope_id in (select v2.class_ids_of(p_student)) and s.bilingual_mode is not null order by s.scope_id limit 1),
    (select s.bilingual_mode from hotrotoan.settings s where s.scope = 'school' and s.scope_id = 'school'),
    'off')
$$;
revoke all on function hotrotoan.che_do_song_ngu(uuid) from public, anon;
grant execute on function hotrotoan.che_do_song_ngu(uuid) to authenticated, service_role;

-- Học sinh xem bản tiếng Anh: chỉ bản đã duyệt, không lộ đáp án
create or replace view hotrotoan.items_en with (security_invoker = true) as
  select i.id, case when i.en_status = 'approved' then i.stem_en end as stem_en,
         case when i.en_status = 'approved' then i.unit_en end as unit_en
  from hotrotoan.items i;
grant select on hotrotoan.items_en to authenticated;
""")

L.append("-- 4. Dữ liệu: thuật ngữ (chờ duyệt)")
vals = []
for t in tv["tu"]:
    vals.append(f"({q(t['ma'])}, {q(t['chuDe'])}, {arr(t['kiNang'])}, {q(t['vi'])}, {q(t['en'])}, {q(t['viDuVi'])}, {q(t['viDuEn'])}, {q(json.dumps(t['doiChieuSach'], ensure_ascii=False))}::jsonb)")
L.append("insert into hotrotoan.glossary (code, topic, skill_codes, term_vi, term_en, example_vi, example_en, book_check) values\n" + ",\n".join(vals) + "\non conflict (code) do nothing;")

L.append("-- 5. Dữ liệu: đề tiếng Anh của 72 câu sàng lọc (chờ duyệt)")
vals = [f"({q(c['ma'])}, {q(c['en'])}, {q(c['donViEn'])})" for c in ch]
L.append("update hotrotoan.items i set stem_en = v.en, unit_en = v.dv from (values\n" + ",\n".join(vals) + "\n) as v(id, en, dv) where i.id = v.id and i.stem_en is null;")

L.append("-- 6. Dữ liệu: gợi ý tiếng Anh cho 27 mã sai lầm (chờ duyệt)")
vals = [f"({q(g['ma'])}, {q(g['en'])})" for g in gy]
L.append("update hotrotoan.misconceptions m set kid_hint_en = v.en from (values\n" + ",\n".join(vals) + "\n) as v(code, en) where m.code = v.code and m.kid_hint_en is null;")

L.append("""-- 7. Chế độ mặc định cả trường: chỉ hiện thẻ thuật ngữ (giáo viên đổi được)
update hotrotoan.settings set bilingual_mode = 'terms' where scope = 'school' and scope_id = 'school' and bilingual_mode is null;

commit;""")

open("sql/20261213000000_hotrotoan_song_ngu.sql", "w", encoding="utf-8").write("\n".join(L) + "\n")
print("ok", len(tv["tu"]), len(ch), len(gy))
