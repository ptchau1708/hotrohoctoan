-- Song ngữ Anh–Việt cho app Hỗ trợ học toán (theo Đề án 2371/QĐ-TTg). Sinh tự động bởi tools/sinh-song-ngu-sql.py.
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

-- 4. Dữ liệu: thuật ngữ (chờ duyệt)
insert into hotrotoan.glossary (code, topic, skill_codes, term_vi, term_en, example_vi, example_en, book_check) values
('TV-001', 'chung', array[]::text[], 'tính', 'calculate', 'Tính 3,5 + 1,25.', 'Calculate 3.5 + 1.25.', '{"cumTim": "calculate", "soLanXuatHien": 40, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-002', 'chung', array[]::text[], 'tính nhẩm', 'mental calculation (mental math)', 'Tính nhẩm: 2,5 × 10.', 'Use mental math: 2.5 × 10.', '{"cumTim": "mental calculation", "soLanXuatHien": 80, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-003', 'chung', array[]::text[], 'đặt tính rồi tính', 'write it in columns, then calculate', 'Đặt tính rồi tính.', 'Write it in columns, then calculate.', '{"cumTim": "line up the decimal", "soLanXuatHien": 0, "coTrongMucTraCuu": false, "ghiChu": "Không có trong sách; là cách nói thông dụng trong sách giáo khoa tiếng Anh tiểu học, cần giáo viên tiếng Anh duyệt."}'::jsonb),
('TV-004', 'chung', array[]::text[], 'tổng', 'sum', 'Tổng của 2 và 3 là 5.', 'The sum of 2 and 3 is 5.', '{"cumTim": "sum", "soLanXuatHien": 675, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-005', 'chung', array[]::text[], 'hiệu', 'difference', 'Hiệu của 7 và 4 là 3.', 'The difference of 7 and 4 is 3.', '{"cumTim": "difference", "soLanXuatHien": 269, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-006', 'chung', array[]::text[], 'tích', 'product', 'Tích của 4 và 5 là 20.', 'The product of 4 and 5 is 20.', '{"cumTim": "product", "soLanXuatHien": 406, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-007', 'chung', array[]::text[], 'thương', 'quotient', 'Thương của 12 và 3 là 4.', 'The quotient of 12 and 3 is 4.', '{"cumTim": "quotient", "soLanXuatHien": 213, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-008', 'chung', array[]::text[], 'số hạng', 'addend', 'Trong 2 + 3, các số hạng là 2 và 3.', 'In 2 + 3, the addends are 2 and 3.', '{"cumTim": "addend", "soLanXuatHien": 22, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-009', 'chung', array[]::text[], 'thừa số', 'factor', 'Trong 4 × 5, các thừa số là 4 và 5.', 'In 4 × 5, the factors are 4 and 5.', '{"cumTim": "factor", "soLanXuatHien": 588, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-010', 'chung', array[]::text[], 'số bị chia', 'dividend', 'Trong 12 : 3, số bị chia là 12.', 'In 12 ÷ 3, the dividend is 12.', '{"cumTim": "dividend", "soLanXuatHien": 15, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-011', 'chung', array[]::text[], 'số chia', 'divisor', 'Trong 12 : 3, số chia là 3.', 'In 12 ÷ 3, the divisor is 3.', '{"cumTim": "divisor", "soLanXuatHien": 44, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-012', 'chung', array[]::text[], 'lớn hơn', 'greater than', '5 lớn hơn 3.', '5 is greater than 3.', '{"cumTim": "greater than", "soLanXuatHien": 155, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-013', 'chung', array[]::text[], 'bé hơn', 'less than', '3 bé hơn 5.', '3 is less than 5.', '{"cumTim": "less than", "soLanXuatHien": 239, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-014', 'chung', array[]::text[], 'bằng', 'equal to', '4/8 bằng 1/2.', '4/8 is equal to 1/2.', '{"cumTim": "equal to", "soLanXuatHien": 121, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-015', 'chung', array[]::text[], 'xếp theo thứ tự từ bé đến lớn', 'order from least to greatest', 'Xếp theo thứ tự từ bé đến lớn.', 'Order from least to greatest.', '{"cumTim": "least to greatest", "soLanXuatHien": 1, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-016', 'chung', array[]::text[], 'tính bằng cách thuận tiện', 'calculate in a convenient way', 'Tính bằng cách thuận tiện: 2,75 + 4,6 + 7,25.', 'Calculate in a convenient way: 2.75 + 4.6 + 7.25.', '{"cumTim": "compatible numbers", "soLanXuatHien": 75, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-017', 'chung', array[]::text[], 'tính chất giao hoán', 'commutative property', '2,75 + 7,25 = 7,25 + 2,75 (tính chất giao hoán).', '2.75 + 7.25 = 7.25 + 2.75 (commutative property).', '{"cumTim": "commutative property", "soLanXuatHien": 29, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-018', 'chung', array[]::text[], 'tính chất kết hợp', 'associative property', '(2,75 + 7,25) + 4,6 dùng tính chất kết hợp.', '(2.75 + 7.25) + 4.6 uses the associative property.', '{"cumTim": "associative property", "soLanXuatHien": 28, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-019', 'chung', array[]::text[], 'nhân một số với một tổng', 'distributive property', '4,7 × 2,5 + 4,7 × 7,5 = 4,7 × (2,5 + 7,5).', '4.7 × 2.5 + 4.7 × 7.5 = 4.7 × (2.5 + 7.5).', '{"cumTim": "distributive property", "soLanXuatHien": 43, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-020', 'chung', array[]::text[], 'ước lượng', 'estimate', 'Ước lượng trước: 6 : 0,25 khoảng 24.', 'Estimate first: 6 ÷ 0.25 is about 24.', '{"cumTim": "estimate", "soLanXuatHien": 139, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-021', 'chung', array[]::text[], 'bài toán có lời văn', 'word problem', 'Đọc bài toán có lời văn hai lần.', 'Read the word problem twice.', '{"cumTim": "word problem", "soLanXuatHien": 5, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-022', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phân số', 'fraction', '3/4 là một phân số.', '3/4 is a fraction.', '{"cumTim": "fraction", "soLanXuatHien": 925, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-023', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'tử số', 'numerator', 'Trong 3/4, tử số là 3.', 'In 3/4, the numerator is 3.', '{"cumTim": "numerator", "soLanXuatHien": 68, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-024', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'mẫu số', 'denominator', 'Trong 3/4, mẫu số là 4.', 'In 3/4, the denominator is 4.', '{"cumTim": "denominator", "soLanXuatHien": 175, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-025', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phân số bằng nhau', 'equivalent fractions', '2/3 và 8/12 là hai phân số bằng nhau.', '2/3 and 8/12 are equivalent fractions.', '{"cumTim": "equivalent fraction", "soLanXuatHien": 4, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-026', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'rút gọn phân số', 'simplify a fraction', 'Rút gọn phân số 12/18.', 'Simplify 12/18.', '{"cumTim": "simplest form", "soLanXuatHien": 12, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-027', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phân số tối giản', 'fraction in simplest form', '2/3 là phân số tối giản.', '2/3 is in simplest form.', '{"cumTim": "simplest form", "soLanXuatHien": 12, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-028', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'quy đồng mẫu số', 'find a common denominator', 'Quy đồng mẫu số 1/2 và 1/3.', 'Find a common denominator for 1/2 and 1/3.', '{"cumTim": "common denominator", "soLanXuatHien": 36, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-029', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'mẫu số chung', 'common denominator', '6 là mẫu số chung của 1/2 và 1/3.', '6 is a common denominator of 1/2 and 1/3.', '{"cumTim": "common denominator", "soLanXuatHien": 36, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-030', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'hỗn số', 'mixed number', '2 1/3 là một hỗn số.', '2 1/3 is a mixed number.', '{"cumTim": "mixed number", "soLanXuatHien": 57, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-031', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phần nguyên', 'whole-number part', 'Trong 2 1/3, phần nguyên là 2.', 'In 2 1/3, the whole-number part is 2.', '{"cumTim": "whole number part", "soLanXuatHien": 2, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-032', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phân số thập phân', 'decimal fraction', '43/10 là một phân số thập phân.', '43/10 is a decimal fraction.', '{"cumTim": "decimal fraction", "soLanXuatHien": 1, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-033', 'PS', array['T5.PS', 'T4.PS', 'T4.PSPT']::text[], 'phân số đảo ngược', 'reciprocal', 'Phân số đảo ngược của 4/5 là 5/4.', 'The reciprocal of 4/5 is 5/4.', '{"cumTim": "reciprocal", "soLanXuatHien": 22, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-034', 'STP', array['T5.STP']::text[], 'số thập phân', 'decimal', '0,25 là một số thập phân.', '0.25 is a decimal.', '{"cumTim": "decimal", "soLanXuatHien": 836, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-035', 'STP', array['T5.STP']::text[], 'dấu phẩy (thập phân)', 'decimal point', 'Tiếng Việt viết 0,25 với dấu phẩy.', 'In English we write 0.25 with a decimal point.', '{"cumTim": "decimal point", "soLanXuatHien": 54, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-036', 'STP', array['T5.STP']::text[], 'hàng', 'place', 'Mỗi chữ số đứng ở một hàng.', 'Each digit has a place.', '{"cumTim": "place value", "soLanXuatHien": 87, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-037', 'STP', array['T5.STP']::text[], 'giá trị theo vị trí (giá trị của chữ số)', 'place value', 'Chữ số 9 trong 52,9 có giá trị 0,9.', 'The place value of 9 in 52.9 is 0.9.', '{"cumTim": "place value", "soLanXuatHien": 87, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-038', 'STP', array['T5.STP']::text[], 'chữ số', 'digit', '52,9 có ba chữ số.', '52.9 has three digits.', '{"cumTim": "digit", "soLanXuatHien": 479, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-039', 'STP', array['T5.STP']::text[], 'hàng đơn vị', 'units place (ones place)', 'Trong 3,07, chữ số 3 ở hàng đơn vị.', 'In 3.07, 3 is in the ones place.', '{"cumTim": "units place", "soLanXuatHien": 3, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-040', 'STP', array['T5.STP']::text[], 'hàng phần mười', 'tenths place', 'Trong 3,46, chữ số 4 ở hàng phần mười.', 'In 3.46, 4 is in the tenths place.', '{"cumTim": "tenths", "soLanXuatHien": 69, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-041', 'STP', array['T5.STP']::text[], 'hàng phần trăm', 'hundredths place', 'Trong 3,46, chữ số 6 ở hàng phần trăm.', 'In 3.46, 6 is in the hundredths place.', '{"cumTim": "hundredths", "soLanXuatHien": 83, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-042', 'STP', array['T5.STP']::text[], 'hàng phần nghìn', 'thousandths place', 'Trong 0,508, chữ số 8 ở hàng phần nghìn.', 'In 0.508, 8 is in the thousandths place.', '{"cumTim": "thousandths", "soLanXuatHien": 65, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-043', 'STP', array['T5.STP']::text[], 'phần thập phân', 'decimal part', 'Phần thập phân của 3,46 là 0,46.', 'The decimal part of 3.46 is 0.46.', '{"cumTim": "decimal part", "soLanXuatHien": 3, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-044', 'STP', array['T5.STP']::text[], 'làm tròn', 'round', 'Làm tròn 3,46 đến hàng phần mười.', 'Round 3.46 to the nearest tenth.', '{"cumTim": "round", "soLanXuatHien": 316, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-045', 'STP', array['T5.STP']::text[], 'làm tròn đến hàng phần mười', 'round to the nearest tenth', '3,46 làm tròn đến hàng phần mười là 3,5.', '3.46 rounded to the nearest tenth is 3.5.', '{"cumTim": "nearest tenth", "soLanXuatHien": 39, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-046', 'STP', array['T5.STP']::text[], 'làm tròn đến số tự nhiên gần nhất', 'round to the nearest whole number', '12,58 làm tròn đến số tự nhiên gần nhất là 13.', '12.58 rounded to the nearest whole number is 13.', '{"cumTim": "nearest whole number", "soLanXuatHien": 20, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-047', 'STP', array['T5.STP']::text[], 'so sánh', 'compare', 'So sánh 0,25 và 0,3.', 'Compare 0.25 and 0.3.', '{"cumTim": "compare", "soLanXuatHien": 131, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-048', 'STP', array['T5.STP']::text[], 'số tự nhiên', 'whole number', '13 là một số tự nhiên.', '13 is a whole number.', '{"cumTim": "whole number", "soLanXuatHien": 535, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-049', 'STPPT', array['T5.STPPT']::text[], 'cộng', 'add', 'Cộng 3,5 và 1,25.', 'Add 3.5 and 1.25.', '{"cumTim": "addend", "soLanXuatHien": 22, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-050', 'STPPT', array['T5.STPPT']::text[], 'trừ', 'subtract', 'Lấy 7,25 trừ 2,5.', 'Subtract 2.5 from 7.25.', '{"cumTim": "subtract", "soLanXuatHien": 306, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-051', 'STPPT', array['T5.STPPT']::text[], 'nhân', 'multiply', 'Nhân 1,2 với 3.', 'Multiply 1.2 by 3.', '{"cumTim": "multiply", "soLanXuatHien": 145, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-052', 'STPPT', array['T5.STPPT']::text[], 'chia', 'divide', 'Chia 4,5 cho 0,5.', 'Divide 4.5 by 0.5.', '{"cumTim": "divide", "soLanXuatHien": 390, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-053', 'STPPT', array['T5.STPPT']::text[], 'thẳng cột dấu phẩy', 'line up the decimal points', 'Đặt các dấu phẩy thẳng cột rồi mới cộng.', 'Line up the decimal points before you add.', '{"cumTim": "line up the decimal", "soLanXuatHien": 0, "coTrongMucTraCuu": false, "ghiChu": "Không có trong sách; là cách nói thông dụng trong sách giáo khoa tiếng Anh tiểu học, cần giáo viên tiếng Anh duyệt."}'::jsonb),
('TV-054', 'STPPT', array['T5.STPPT']::text[], 'dời dấu phẩy sang phải', 'move the decimal point to the right', 'Nhân với 10: dời dấu phẩy sang phải một chữ số.', 'To multiply by 10, move the decimal point one place to the right.', '{"cumTim": "decimal point", "soLanXuatHien": 54, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-055', 'STPPT', array['T5.STPPT']::text[], 'dời dấu phẩy sang trái', 'move the decimal point to the left', 'Chia cho 100: dời dấu phẩy sang trái hai chữ số.', 'To divide by 100, move the decimal point two places to the left.', '{"cumTim": "decimal point", "soLanXuatHien": 54, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-056', 'STPPT', array['T5.STPPT']::text[], 'nhớ (sang hàng bên trái)', 'regroup (carry)', '100 phần trăm là 1 đơn vị, nhớ sang hàng đơn vị.', '100 hundredths make 1 one, so regroup.', '{"cumTim": "regroup", "soLanXuatHien": 98, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-057', 'TSPT', array['T5.TSPT']::text[], 'tỉ số', 'ratio', 'Tỉ số của 3 và 4 là 3 : 4 hay 3/4.', 'The ratio of 3 to 4 is 3 : 4 or 3/4.', '{"cumTim": "ratio", "soLanXuatHien": 1002, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-058', 'TSPT', array['T5.TSPT']::text[], 'tỉ số phần trăm', 'percent', 'Tỉ số phần trăm của 15 và 60 là 25%.', 'The percent of 15 out of 60 is 25%.', '{"cumTim": "percent", "soLanXuatHien": 755, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-059', 'TSPT', array['T5.TSPT']::text[], 'phần trăm (%)', 'percent (%)', '20% nghĩa là 20 phần trong 100 phần.', '20% means 20 out of 100.', '{"cumTim": "percent", "soLanXuatHien": 755, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-060', 'TSPT', array['T5.TSPT']::text[], 'tìm 20% của 150', 'find 20% of 150', 'Tìm 20% của 150.', 'Find 20% of 150.', '{"cumTim": "percent of", "soLanXuatHien": 230, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-061', 'TSPT', array['T5.TSPT']::text[], 'tăng … %', 'increase by … %', 'Giá tăng 10%.', 'The price increases by 10%.', '{"cumTim": "percent increase", "soLanXuatHien": 0, "coTrongMucTraCuu": false, "ghiChu": "Không có trong sách; là cách nói thông dụng trong sách giáo khoa tiếng Anh tiểu học, cần giáo viên tiếng Anh duyệt."}'::jsonb),
('TV-062', 'TSPT', array['T5.TSPT']::text[], 'giảm … %', 'decrease by … %', 'Giá giảm 10%.', 'The price decreases by 10%.', '{"cumTim": "percent decrease", "soLanXuatHien": 0, "coTrongMucTraCuu": false, "ghiChu": "Không có trong sách; là cách nói thông dụng trong sách giáo khoa tiếng Anh tiểu học, cần giáo viên tiếng Anh duyệt."}'::jsonb),
('TV-063', 'TSPT', array['T5.TSPT']::text[], 'giảm giá', 'discount', 'Cửa hàng giảm giá 10%.', 'The shop gives a 10% discount.', '{"cumTim": "discount", "soLanXuatHien": 23, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-064', 'TSPT', array['T5.TSPT']::text[], 'tỉ lệ bản đồ', 'scale (map scale)', 'Bản đồ tỉ lệ 1 : 500.', 'The map scale is 1 : 500.', '{"cumTim": "scale drawing", "soLanXuatHien": 2, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-065', 'TSPT', array['T5.TSPT']::text[], 'độ dài thật', 'actual length', '4 cm trên bản đồ ứng với 20 m độ dài thật.', '4 cm on the map is 20 m in actual length.', '{"cumTim": "actual", "soLanXuatHien": 47, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-066', 'TSPT', array['T5.TSPT']::text[], 'số bé / số lớn', 'smaller number / greater number', 'Tìm số bé.', 'Find the smaller number.', '{"cumTim": "greater number", "soLanXuatHien": 5, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-067', 'TSPT', array['T5.TSPT']::text[], 'sơ đồ đoạn thẳng', 'bar model (tape diagram)', 'Vẽ sơ đồ đoạn thẳng gồm 2 phần và 3 phần.', 'Draw a bar model with 2 parts and 3 parts.', '{"cumTim": "bar model", "soLanXuatHien": 1, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-068', 'TSPT', array['T5.TSPT']::text[], 'máy tính cầm tay', 'calculator', 'Dùng máy tính cầm tay, tìm 12% của 2 500.', 'Use a calculator to find 12% of 2 500.', '{"cumTim": "calculator", "soLanXuatHien": 271, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-069', 'DL', array['T5.DL', 'T4.DL']::text[], 'đơn vị đo', 'unit of measurement', 'Ki-lô-gam là một đơn vị đo.', 'Kilogram is a unit of measurement.', '{"cumTim": "unit of measure", "soLanXuatHien": 9, "coTrongMucTraCuu": false, "ghiChu": null}'::jsonb),
('TV-070', 'DL', array['T5.DL', 'T4.DL']::text[], 'bảng đơn vị đo', 'metric conversion table', 'Dùng bảng đơn vị đo: 1 m = 100 cm.', 'Use the metric table: 1 m = 100 cm.', '{"cumTim": "metric", "soLanXuatHien": 281, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-071', 'DL', array['T5.DL', 'T4.DL']::text[], 'đổi đơn vị', 'convert units', 'Đổi 450 g ra ki-lô-gam.', 'Convert 450 g to kilograms.', '{"cumTim": "convert", "soLanXuatHien": 21, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-072', 'DL', array['T5.DL', 'T4.DL']::text[], 'mét, xăng-ti-mét, ki-lô-mét', 'meter, centimeter, kilometer', '3 m 5 cm = 3,05 m.', '3 m 5 cm = 3.05 m.', '{"cumTim": "centimeter", "soLanXuatHien": 451, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-073', 'DL', array['T5.DL', 'T4.DL']::text[], 'ki-lô-gam, gam', 'kilogram, gram', '4 kg 25 g = 4,025 kg.', '4 kg 25 g = 4.025 kg.', '{"cumTim": "kilogram", "soLanXuatHien": 61, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-074', 'DL', array['T5.DL', 'T4.DL']::text[], 'lít, mi-li-lít', 'liter, milliliter', 'Can chứa 2,75 l dầu.', 'The can holds 2.75 l of oil.', '{"cumTim": "liter", "soLanXuatHien": 125, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-075', 'DL', array['T5.DL', 'T4.DL']::text[], 'khối lượng', 'mass (weight)', 'Khối lượng gói bánh là 0,45 kg.', 'The mass of the pack is 0.45 kg.', '{"cumTim": "mass", "soLanXuatHien": 68, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-076', 'DL', array['T5.DL', 'T4.DL']::text[], 'thể tích', 'volume', 'Thể tích viên đá là 250 cm³.', 'The volume of the stone is 250 cm³.', '{"cumTim": "volume", "soLanXuatHien": 1261, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-077', 'DL', array['T5.DL', 'T4.DL']::text[], 'xăng-ti-mét khối', 'cubic centimeter', '1 ml bằng 1 xăng-ti-mét khối.', '1 ml is 1 cubic centimeter.', '{"cumTim": "cubic centimeter", "soLanXuatHien": 84, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-078', 'DL', array['T5.DL', 'T4.DL']::text[], 'hình hộp chữ nhật', 'rectangular prism', 'Cái hộp có dạng hình hộp chữ nhật.', 'A box is a rectangular prism.', '{"cumTim": "rectangular prism", "soLanXuatHien": 16, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-079', 'DL', array['T5.DL', 'T4.DL']::text[], 'hình lập phương', 'cube', 'Con xúc xắc có dạng hình lập phương.', 'A dice is a cube.', '{"cumTim": "cube", "soLanXuatHien": 326, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-080', 'DL', array['T5.DL', 'T4.DL']::text[], 'diện tích', 'area', 'Diện tích hình chữ nhật là 32 cm².', 'The area of the rectangle is 32 cm².', '{"cumTim": "area", "soLanXuatHien": 802, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-081', 'DL', array['T5.DL', 'T4.DL']::text[], 'chu vi', 'perimeter', 'Chu vi hình chữ nhật là 24 cm.', 'The perimeter of the rectangle is 24 cm.', '{"cumTim": "perimeter", "soLanXuatHien": 101, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-082', 'DL', array['T5.DL', 'T4.DL']::text[], 'hình tròn, chu vi hình tròn', 'circle, circumference', 'Chu vi hình tròn bằng khoảng 3,14 × đường kính.', 'The circumference of a circle is about 3.14 × diameter.', '{"cumTim": "circumference", "soLanXuatHien": 44, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb),
('TV-083', 'DL', array['T5.DL', 'T4.DL']::text[], 'bán kính, đường kính', 'radius, diameter', 'Đường kính gấp đôi bán kính.', 'The diameter is twice the radius.', '{"cumTim": "radius", "soLanXuatHien": 53, "coTrongMucTraCuu": true, "ghiChu": null}'::jsonb)
on conflict (code) do nothing;
-- 5. Dữ liệu: đề tiếng Anh của 72 câu sàng lọc (chờ duyệt)
update hotrotoan.items i set stem_en = v.en, unit_en = v.dv from (values
('PS-RG-1', 'Simplify the fraction 12/18 to simplest form.', null),
('PS-RG-2', 'Simplify the fraction 24/36 to simplest form.', null),
('PS-RG-3', 'Class 5A has 60 students. 45 of them like shuttlecock kicking. Write a fraction in simplest form for the students who like shuttlecock kicking out of the whole class.', null),
('PS-QD-1', 'Write >, < or = : 3/4 … 3/8', null),
('PS-QD-2', 'Find the missing number: 2/3 = …/12', null),
('PS-QD-3', 'An has read 5/6 of a storybook. Binh has read 7/12 of the same storybook. Write >, < or = : 5/6 … 7/12', null),
('PS-HS-1', 'Write the mixed number 2 1/3 as a fraction.', null),
('PS-HS-2', 'Write the mixed number 3 2/5 as a fraction.', null),
('PS-HS-3', 'A rope is 4 3/10 m long. Write the length of the rope as a decimal fraction (in meters).', 'm'),
('PS-4PT-1', 'Calculate: 1/4 + 3/8', null),
('PS-4PT-2', 'Calculate: 5/6 − 1/3', null),
('PS-4PT-3', 'Calculate: 2/3 ÷ 4/5', null),
('PS-KM-1', 'Calculate: 1/2 + 1/3', null),
('PS-KM-2', 'Calculate: 2/3 + 1/4', null),
('PS-KM-3', 'Calculate: 3/4 − 2/5', null),
('PS-GT-1', 'Mom bought 3/4 kg of sugar and used 1/2 kg. How many kilograms of sugar are left?', 'kg'),
('PS-GT-2', 'In the morning, a shop sold 2/5 of its rice. In the afternoon, it sold 1/3 of its rice. What fraction of the rice did it sell in both parts of the day?', null),
('PS-GT-3', 'A piece of cloth is 2/3 m long. It is cut into pieces that are each 2/9 m long. How many pieces are there?', 'pieces'),
('STP-DV-1', 'Write the decimal that has 3 ones and 7 hundredths.', null),
('STP-DV-2', 'Write the decimal that has 25 ones and 4 thousandths.', null),
('STP-DV-3', 'Write the decimal "zero point five zero eight" (0 ones, 5 tenths, 8 thousandths).', null),
('STP-CT-1', 'What is the value of the digit 9 in 52.9?', null),
('STP-CT-2', 'What is the value of the digit 7 in 3.475?', null),
('STP-CT-3', 'What is the value of the digit 6 in 108.36?', null),
('STP-SS-1', 'Write >, < or = : 0.25 … 0.3', null),
('STP-SS-2', 'Write >, < or = : 2.5 … 2.45', null),
('STP-SS-3', 'Nam jumped 0.7 m. Ha jumped 0.65 m. Write >, < or = : 0.7 … 0.65', null),
('STP-SX-1', 'Order the numbers from least to greatest: 0.5; 0.45; 0.6', null),
('STP-SX-2', 'Order the numbers from least to greatest: 3.2; 3.15; 3.09', null),
('STP-SX-3', 'Four children ran 100 m. Their times were 1.08 minutes, 1.8 minutes, 1.75 minutes and 1.5 minutes. Order the times from least to greatest.', null),
('STP-SD-1', 'Write the missing decimal: 3 m 5 cm = … m', 'm'),
('STP-SD-2', 'Write the missing decimal: 4 kg 25 g = … kg', 'kg'),
('STP-SD-3', 'A pack of cakes weighs 450 g. Write its mass as a decimal in kilograms.', 'kg'),
('STP-LT-1', 'Round 3.46 to the nearest tenth.', null),
('STP-LT-2', 'Round 12.58 to the nearest whole number.', null),
('STP-LT-3', 'The road from Lan''s house to school is 5.678 km long. Round this number to the nearest hundredth.', 'km'),
('STPPT-CT-1', 'Write it in columns, then calculate: 3.5 + 1.25', null),
('STPPT-CT-2', 'Write it in columns, then calculate: 15 + 2.7', null),
('STPPT-CT-3', 'Write it in columns, then calculate: 7.25 − 2.5', null),
('STPPT-N-1', 'Calculate: 1.2 × 3', null),
('STPPT-N-2', 'Calculate: 4.6 × 1.5', null),
('STPPT-N-3', 'Calculate: 2.5 × 0.12', null),
('STPPT-C-1', 'Calculate: 4.5 ÷ 0.5', null),
('STPPT-C-2', 'Calculate: 7.2 ÷ 2.4', null),
('STPPT-C-3', 'Calculate: 6 ÷ 0.25', null),
('STPPT-10-1', 'Use mental math: 2.5 × 10', null),
('STPPT-10-2', 'Use mental math: 0.72 × 100', null),
('STPPT-10-3', 'Use mental math: 34.5 ÷ 100', null),
('STPPT-TC-1', 'Calculate in a convenient way: 2.75 + 4.6 + 7.25', null),
('STPPT-TC-2', 'Calculate in a convenient way: 4.7 × 2.5 + 4.7 × 7.5', null),
('STPPT-TC-3', 'Calculate in a convenient way: 1.25 × 3.6 × 8', null),
('STPPT-GT-1', 'The first can has 2.75 l of oil. The second can has 1.5 l of oil. How many liters of oil are there in both cans?', 'l'),
('STPPT-GT-2', '1 m of an iron bar weighs 2.4 kg. How many kilograms does 0.5 m of the same bar weigh?', 'kg'),
('STPPT-GT-3', '9 l of sugarcane juice is poured equally into bottles. Each bottle holds 0.75 l. How many bottles are filled?', 'bottles'),
('TS-NB-1', 'Write the ratio of 3 to 4.', null),
('TS-NB-2', 'Class 5B has 12 boys and 15 girls. Write the ratio of the number of girls to the number of boys.', null),
('TS-NB-3', 'A box has 5 blue marbles and 3 red marbles. Write the ratio of the number of blue marbles to the number of marbles in the box.', null),
('TS-BD-1', 'A map has a scale of 1 : 500. A line 4 cm long on the map stands for how many meters in real life?', 'm'),
('TS-BD-2', 'A map has a scale of 1 : 1 000 000. A road is 5 cm long on the map. How many kilometers long is it in real life?', 'km'),
('TS-BD-3', 'A map has a scale of 1 : 100 000. A road is 2.5 cm long on the map. How many kilometers long is it in real life?', 'km'),
('TS-THT-1', 'The sum of two numbers is 60. The ratio of the smaller number to the greater number is 2/3. Find the smaller number.', null),
('TS-THT-2', 'The difference of two numbers is 20. The ratio of the smaller number to the greater number is 2/3. Find the greater number.', null),
('TS-THT-3', 'Two classes collected 120 kg of waste paper. Class 5A collected 3/5 as much paper as Class 5B. How many kilograms did Class 5B collect?', 'kg'),
('TS-PT-1', 'Find the percent ratio of 15 to 60.', null),
('TS-PT-2', 'Find the percent ratio of 18 to 24.', null),
('TS-PT-3', 'Class 5C has 40 students. 14 students got an award. What percent of the class got an award?', null),
('TS-GT-1', 'Find 20% of 150.', null),
('TS-GT-2', 'A garden has 80 trees. 15% of them are orange trees. How many orange trees are there?', 'trees'),
('TS-GT-3', 'A school bag costs 200 000 dong. The shop lowers the price by 10%. The next week, it raises the new price by 10%. What is the final price of the bag in dong?', 'dong'),
('TS-MT-1', 'Use a calculator to find the percent ratio of 45 to 120.', null),
('TS-MT-2', 'Use a calculator to find 12% of 2 500.', null),
('TS-MT-3', 'A school has 1 250 students. This year the number of students increases by 8%. Use a calculator to find the number of students this year.', 'students')
) as v(id, en, dv) where i.id = v.id and i.stem_en is null;
-- 6. Dữ liệu: gợi ý tiếng Anh cho 27 mã sai lầm (chờ duyệt)
update hotrotoan.misconceptions m set kid_hint_en = v.en from (values
('CONG-TU-CONG-MAU', 'To add fractions, make the denominators the same. Then add only the numerators and keep the denominator!'),
('KHONG-QUY-DONG', 'If the denominators are different, find a common denominator first. Then compare, add or subtract!'),
('QUY-DONG-CHI-NHAN-MAU', 'If you multiply the denominator by a number, multiply the numerator by the same number!'),
('CONG-CUNG-SO-TU-MAU', 'A fraction stays the same only when you MULTIPLY or DIVIDE the numerator and denominator by the same number!'),
('PS-MAU-LON-HON-LON-HON', 'When you cut a cake into more pieces, each piece is smaller!'),
('RUT-GON-CHUA-TOI-GIAN', 'After you simplify, check: can the numerator and denominator still be divided by the same number?'),
('CHIA-PS-KHONG-DAO', 'To divide by a fraction, multiply by the reciprocal of the SECOND fraction!'),
('SO-SANH-STP-THEO-DO-DAI', 'Compare place by place from left to right: tenths first, then hundredths!'),
('STP-KHONG-THANG-DAU-PHAY', 'Line up the decimal points before you calculate!'),
('STP-NHAN-SAI-DAU-PHAY', 'Count all the decimal places in both factors. The product has that many decimal places!'),
('NHAN-10-THEM-0-STP', 'To multiply by 10 or 100, move the decimal point 1 or 2 places to the right!'),
('DOI-DON-VI-SAI-HE-SO', 'Write the unit table again and remember how many times bigger each unit is than the next one!'),
('PHAN-TRAM-CONG-THANG', 'To find 20% of 150, divide 150 by 100, then multiply by 20!'),
('PHAN-TRAM-QUEN-NHAN-100', 'Find the quotient, then multiply by 100 and write the % sign!'),
('TONG-HIEU-NHAM-SO', '(Sum + difference) ÷ 2 is the GREATER number. (Sum − difference) ÷ 2 is the SMALLER number. Check that they add up to the sum!'),
('GIA-TRI-CHU-SO-NHAM-HANG', 'A digit''s value depends on its place. Count the places carefully!'),
('LAM-TRON-CAT-BO', 'Look at the digit just to the right: 5 or more, round up!'),
('HON-SO-DOI-SAI', 'Multiply the whole number by the denominator, then add the numerator. Keep the denominator!'),
('STP-CHIA-QUEN-DOI-PHAY', 'If you move the decimal point in the divisor, move it the same number of places in the dividend!'),
('STP-THUONG-SAI-DAU-PHAY', 'Estimate the quotient first. To divide by 10, move the decimal point to the LEFT!'),
('STP-LAM-TRON-SAI-HANG', 'Underline the place you are rounding to first. Then look at the digit just to the right!'),
('TI-SO-DAO-THU-TU', 'The ratio of a to b: write a first (on top), then b (below)!'),
('TONG-TI-QUEN-TONG-PHAN', 'Draw a bar model and count the parts: add the parts for a sum problem, subtract them for a difference problem!'),
('TI-LE-BD-QUEN-DOI-DV', 'Multiply by the scale to get centimeters first. Then change to meters or kilometers!'),
('STP-TACH-PHAN-NGUYEN', '100 hundredths make 1 whole! When the decimal part makes a whole, carry it to the ones place.'),
('PT-KHAC-CO-SO', 'The number you compare with is 100%. After each increase or decrease, the new number is the new 100%!'),
('PT-CHI-TIM-PHAN-TANG-GIAM', 'After you find the increase (or decrease), add it to (or subtract it from) the starting number!')
) as v(code, en) where m.code = v.code and m.kid_hint_en is null;
-- 7. Chế độ mặc định cả trường: chỉ hiện thẻ thuật ngữ (giáo viên đổi được)
update hotrotoan.settings set bilingual_mode = 'terms' where scope = 'school' and scope_id = 'school' and bilingual_mode is null;

commit;
