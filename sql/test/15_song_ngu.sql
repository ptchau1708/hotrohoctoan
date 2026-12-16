-- Kiểm thử migration song ngữ Anh–Việt (chạy sau 10_kiem_tra_quyen.sql).
\set ON_ERROR_STOP on
\set QUIET on
\set GV1 '00000000-0000-0000-0000-0000000000a1'
\set GV2 '00000000-0000-0000-0000-0000000000a2'
\set TT  '00000000-0000-0000-0000-0000000000a3'
\set HS1 '00000000-0000-0000-0000-0000000000b1'
\set PH1 '00000000-0000-0000-0000-0000000000c1'

-- 1. Dữ liệu
do $$ begin
  assert (select count(*) from hotrotoan.glossary) = 83, 'phải có 83 thuật ngữ';
  assert (select count(*) from hotrotoan.items where purpose = 'screening' and stem_en is not null) = 72, '72 câu có đề tiếng Anh';
  assert (select count(*) from hotrotoan.misconceptions where kid_hint_en is not null) = 27, '27 gợi ý tiếng Anh';
  assert (select count(*) from hotrotoan.glossary where status = 'pending') = 83, 'thuật ngữ đều chờ duyệt';
  assert hotrotoan.che_do_song_ngu('00000000-0000-0000-0000-0000000000b1') = 'terms', 'mặc định cả trường: thẻ thuật ngữ';
  assert (select stem_en from hotrotoan.items where id = 'STPPT-C-1') = 'Calculate: 4.5 ÷ 0.5', 'đề tiếng Anh đúng quy ước';
  raise notice '1. Dữ liệu song ngữ: OK';
end $$;

-- 2. Học sinh chưa thấy bản tiếng Anh chờ duyệt
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.glossary) = 0, 'HS không thấy thuật ngữ chờ duyệt';
  assert (select count(*) from hotrotoan.items_en where stem_en is not null) = 0, 'HS không thấy đề tiếng Anh chờ duyệt';
  raise notice '2. HS chưa thấy bản chờ duyệt: OK';
end $$;
commit;

-- 3. Tổ trưởng duyệt thuật ngữ và đề tiếng Anh; giáo viên thường không duyệt được thuật ngữ
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV2', true);
do $$ declare n int; begin
  update hotrotoan.glossary set status = 'approved' where code = 'TV-023';
  get diagnostics n = row_count;
  assert n = 0, 'GV thường không duyệt được thuật ngữ';
  raise notice '3a. GV thường không duyệt được: OK';
end $$;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'TT', true);
update hotrotoan.glossary set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now() where topic = 'STP';
update hotrotoan.items set status = 'approved', en_status = 'approved' where id in ('STP-SS-1', 'STP-SS-2');
commit;

-- 4. Học sinh thấy bản đã duyệt, vẫn không thấy đáp án
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.glossary) = (select count(*) from hotrotoan.glossary where topic = 'STP'), 'HS chỉ thấy thuật ngữ đã duyệt';
  assert (select count(*) from hotrotoan.items_en where stem_en is not null) = 2, 'HS thấy 2 đề tiếng Anh đã duyệt';
  assert (select count(*) from hotrotoan.item_keys) = 0, 'HS vẫn không đọc được đáp án';
  raise notice '4. HS thấy bản đã duyệt: OK';
end $$;
commit;

-- 5. Chế độ song ngữ: mức cụ thể nhất thắng
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
insert into hotrotoan.settings (scope, scope_id, bilingual_mode) values ('class', 'c-5a2', 'side_by_side')
  on conflict (scope, scope_id) do update set bilingual_mode = excluded.bilingual_mode;
commit;
do $$ begin
  assert hotrotoan.che_do_song_ngu('00000000-0000-0000-0000-0000000000b1') = 'side_by_side', 'lớp 5A2 bật đề hai thứ tiếng';
end $$;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'PH1', true);
insert into hotrotoan.settings (scope, scope_id, bilingual_mode) values ('student', '00000000-0000-0000-0000-0000000000b1', 'off')
  on conflict (scope, scope_id) do update set bilingual_mode = excluded.bilingual_mode;
commit;
do $$ begin
  assert hotrotoan.che_do_song_ngu('00000000-0000-0000-0000-0000000000b1') = 'off', 'phụ huynh tắt cho con: thắng lớp';
  raise notice '5. Chế độ song ngữ: OK';
end $$;

-- 6. Gợi ý tiếng Anh không quá 150 ký tự
do $$ begin
  begin
    update hotrotoan.misconceptions set kid_hint_en = repeat('a', 151) where code = 'LAM-TRON-CAT-BO';
    assert false, 'phải chặn gợi ý quá dài';
  exception when check_violation then null;
  end;
  raise notice '6. Giới hạn 150 ký tự: OK';
end $$;
