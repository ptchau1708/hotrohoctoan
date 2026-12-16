-- Kiểm thử 5 view chỉ đọc hotrotoan.openedu_*: đúng cột, đúng quyền, RLS của OPEN-EDU vẫn áp dụng.
\set ON_ERROR_STOP on
\set AD  '00000000-0000-0000-0000-00000000000a'
\set GV1 '00000000-0000-0000-0000-0000000000a1'
\set HS1 '00000000-0000-0000-0000-0000000000b1'
\set PH1 '00000000-0000-0000-0000-0000000000c1'

-- Dữ liệu thêm: tiên quyết, một kĩ năng môn khác, một kĩ năng ẩn, hai mã sai lầm OPEN-EDU
update v2.skills set prereqs = '{T4.PS.QUY-DONG,T4.PS.SO-SANH}' where code = 'T5.PS.QUY-DONG-SO-SANH';
insert into v2.skills (code, grade, topic, short, subject) values ('TV5.DOC', 5, 'Đọc', 'Đọc hiểu', 'tieng-viet');
insert into v2.skills (code, grade, topic, short, hidden) values ('T5.AN.THU', 5, 'Ẩn', 'Kĩ năng đã ẩn', true);
insert into v2.misconceptions values
  ('CONG-TU-CONG-MAU', 'Cộng tử với tử, mẫu với mẫu', 'Quy đồng rồi cộng tử', 'T4.PSPT.CONG-TRU', 'T4.PS.QUY-DONG'),
  ('LAM-TRON-CAT-BO', 'Làm tròn bằng cách cắt bỏ', 'Nhìn chữ số bên phải', 'T4.STN.LAM-TRON', 'T4.STN.LAM-TRON');
update v2.profiles set username = 'hs1-dang-nhap', external_code = 'MA-NGOAI-1', settings = '{"bi_mat": true}' where id = '00000000-0000-0000-0000-0000000000b1';

-- 1. Cấu trúc: 5 view, đều security_invoker, không lộ cột riêng tư, anon không có quyền
do $$ declare n int; begin
  select count(*) into n from pg_class c join pg_namespace s on s.oid = c.relnamespace
   where s.nspname = 'hotrotoan' and c.relkind = 'v' and c.relname like 'openedu_%'
     and 'security_invoker=true' = any (c.reloptions);
  assert n = 5, format('phải có 5 view security_invoker, có %s', n);
  assert not exists (select 1 from information_schema.columns where table_schema = 'hotrotoan' and table_name = 'openedu_profiles'
                     and column_name in ('username', 'settings', 'legacy', 'external_code')), 'view hồ sơ không được lộ cột riêng tư';
  assert not has_table_privilege('anon', 'hotrotoan.openedu_profiles', 'select'), 'anon không đọc được hồ sơ';
  assert not has_table_privilege('anon', 'hotrotoan.openedu_skills', 'select'), 'anon không đọc được kĩ năng';
  assert not has_table_privilege('authenticated', 'hotrotoan.openedu_profiles', 'update'), 'authenticated không được sửa qua view';
  raise notice '1. Cấu trúc và quyền: OK';
end $$;

-- 2. Kĩ năng: chỉ môn Toán, bỏ kĩ năng ẩn, có tiên quyết
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.openedu_skills) = 160, 'HS thấy đủ 160 kĩ năng Toán';
  assert not exists (select 1 from hotrotoan.openedu_skills where code in ('TV5.DOC', 'T5.AN.THU')), 'không có kĩ năng môn khác/đã ẩn';
  assert (select prereqs from hotrotoan.openedu_skills where code = 'T5.PS.QUY-DONG-SO-SANH') = '{T4.PS.QUY-DONG,T4.PS.SO-SANH}', 'có tiên quyết';
  assert (select root_skill from hotrotoan.openedu_misconceptions where code = 'CONG-TU-CONG-MAU') = 'T4.PS.QUY-DONG', 'đọc được kĩ năng gốc của mã';
  raise notice '2. Kĩ năng và mã sai lầm: OK';
end $$;

-- 3. Học sinh: chỉ thấy lớp mình, bạn cùng lớp, thầy cô; không thấy học sinh lớp khác và phụ huynh
do $$ begin
  assert (select count(*) from hotrotoan.openedu_classes) = 1, 'HS chỉ thấy lớp mình';
  assert (select id from hotrotoan.openedu_classes) = 'c-5a2', 'đúng lớp 5A2';
  assert not exists (select 1 from hotrotoan.openedu_profiles where id = '00000000-0000-0000-0000-0000000000b2'), 'không thấy HS lớp khác';
  assert not exists (select 1 from hotrotoan.openedu_profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'không thấy phụ huynh';
  assert (select count(*) from hotrotoan.openedu_profiles) = 5, 'thấy mình + 4 thầy cô/quản trị';
  begin
    update hotrotoan.openedu_profiles set name = 'Đổi tên' where id = auth.uid();
    assert false, 'HS không được sửa hồ sơ qua view';
  exception when insufficient_privilege then null;
  end;
  raise notice '3. Học sinh: OK';
end $$;
commit;

-- 4. Phụ huynh: thấy con và lớp của con
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'PH1', true);
do $$ begin
  assert exists (select 1 from hotrotoan.openedu_profiles where id = '00000000-0000-0000-0000-0000000000b1'), 'PH thấy con';
  assert not exists (select 1 from hotrotoan.openedu_profiles where id = '00000000-0000-0000-0000-0000000000b2'), 'PH không thấy HS khác lớp';
  assert (select array_agg(id) from hotrotoan.openedu_classes) = '{c-5a2}', 'PH thấy đúng lớp của con';
  raise notice '4. Phụ huynh: OK';
end $$;
commit;

-- 5. Giáo viên: thấy toàn trường như trên OPEN-EDU
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
do $$ begin
  assert (select count(*) from hotrotoan.openedu_profiles) = 7, 'GV thấy mọi hồ sơ';
  assert (select count(*) from hotrotoan.openedu_classes) = 2, 'GV thấy mọi lớp';
  raise notice '5. Giáo viên: OK';
end $$;
commit;

-- 6. Chưa đăng nhập (anon): bị chặn
begin; set local role anon;
do $$ begin
  begin
    perform 1 from hotrotoan.openedu_skills limit 1;
    assert false, 'anon không đọc được';
  exception when insufficient_privilege then null;
  end;
  raise notice '6. Chưa đăng nhập bị chặn: OK';
end $$;
commit;
\echo 'KIỂM THỬ VIEW OPENEDU ĐỀU ĐẠT'
