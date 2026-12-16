-- Kiểm thử RLS và các hàm RPC của schema hotrotoan trên PostgreSQL cục bộ.
-- Mỗi khối: đóng vai một người (role authenticated + mã người dùng), kiểm tra bằng assert.
\set ON_ERROR_STOP on
\set QUIET on

-- Mã người dùng thử
\set AD  '00000000-0000-0000-0000-00000000000a'
\set GV1 '00000000-0000-0000-0000-0000000000a1'
\set GV2 '00000000-0000-0000-0000-0000000000a2'
\set TT  '00000000-0000-0000-0000-0000000000a3'
\set HS1 '00000000-0000-0000-0000-0000000000b1'
\set HS2 '00000000-0000-0000-0000-0000000000b2'
\set PH1 '00000000-0000-0000-0000-0000000000c1'

-- Quản trị thêm tổ trưởng vào danh sách người duyệt (qua RLS, không phải siêu người dùng)
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'AD', true);
insert into hotrotoan.reviewers (user_id, added_by) values (:'TT', :'AD');
commit;

-- 1. Dữ liệu khởi tạo
do $$ begin
  assert (select count(*) from hotrotoan.misconceptions) = 27, 'phải có 27 mã';
  assert (select count(*) from hotrotoan.items where purpose = 'screening') = 72, 'phải có 72 câu sàng lọc';
  assert (select count(*) from hotrotoan.item_distractors) = 146, 'phải có 146 đáp án sai dự đoán';
  assert (select count(*) from hotrotoan.mascots) = 7, 'phải có 7 linh vật';
  assert (select (hotrotoan.cong_tac_cua('00000000-0000-0000-0000-0000000000b1')).ghi_muc_2) is true, 'mặc định ghi mức 2';
  raise notice '1. Dữ liệu khởi tạo: OK';
end $$;

-- 2. Học sinh: chưa thấy câu/thẻ chờ duyệt, không bao giờ thấy đáp án, không tự ghi kết quả
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.items) = 0, 'HS không thấy câu chờ duyệt';
  assert (select count(*) from hotrotoan.item_keys) = 0, 'HS không đọc được đáp án';
  assert (select count(*) from hotrotoan.item_distractors) = 0, 'HS không đọc được đáp án sai';
  assert (select count(*) from hotrotoan.mascots) = 0, 'HS chưa thấy thẻ chờ duyệt';
  assert (select count(*) from hotrotoan.misconceptions) = 17, 'HS thấy 17 mã đã duyệt (để hiện gợi ý)';
  begin
    insert into hotrotoan.attempts (session_id, student_id, item_id, answer, answer_norm, correct, client_event_id)
    values (gen_random_uuid(), auth.uid(), 'PS-RG-1', '2/3', '2/3', true, 'tu-ghi-0001');
    raise exception 'HS tự ghi được kết quả — SAI';
  exception when insufficient_privilege then null; end;
  begin
    perform hotrotoan.nap_cau_hoi('x.xlsx', '[{}]'::jsonb);
    raise exception 'HS nạp được câu hỏi — SAI';
  exception when insufficient_privilege then null; end;
  raise notice '2. Học sinh trước khi duyệt: OK';
end $$;
commit;

-- 3. Giáo viên 5A2 nạp tình huống (1 mã có sẵn + 1 mã mới), câu hỏi, sổ lỗi thực tế
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
do $$ declare r jsonb; begin
  r := hotrotoan.nap_tinh_huong('Mau-nap-tinh-huong-sai.xlsx', (select data from public.du_lieu_thu where ten = 'tinh_huong'), (select data from public.du_lieu_thu where ten = 'bao_cao_th'));
  assert (r ->> 'moi')::int = 2 and (r ->> 'maMoi')::int = 1, 'nạp 2 tình huống, 1 mã mới: ' || r::text;
  assert (select count(*) from hotrotoan.situation_supports) = 8, '2 tình huống × 4 bước';
  assert (select review_status from hotrotoan.misconceptions where code = 'THUONG-THIEU-SO-0') = 'pending', 'mã mới chờ duyệt';
  -- nạp lại cùng file: cập nhật, không nhân bản
  r := hotrotoan.nap_tinh_huong('Mau-nap-tinh-huong-sai.xlsx', (select data from public.du_lieu_thu where ten = 'tinh_huong'));
  assert (r ->> 'capNhat')::int = 2 and (select count(*) from hotrotoan.situations) = 2, 'nạp lại phải cập nhật';
  r := hotrotoan.nap_cau_hoi('Mau-nap-cau-hoi.xlsx', (select data from public.du_lieu_thu where ten = 'cau_hoi'));
  assert (r ->> 'soCau')::int = 2, 'nạp 2 câu';
  assert (select options from hotrotoan.items where id = 'TS-GT-9')::text not like '%misconception%', 'phương án không lộ mã sai lầm';
  r := hotrotoan.nap_loi_thuc_te('Mau-nap-tinh-huong-sai.xlsx', (select data from public.du_lieu_thu where ten = 'loi_thuc_te'));
  assert (r ->> 'soDong')::int = 2 and (select count(*) from hotrotoan.real_error_logs where class_id = 'c-5a2') = 2, 'ghi 2 lỗi thực tế vào lớp 5A2';
  assert (select count(*) from hotrotoan.real_error_logs where guessed_code is null) = 1, 'dòng chưa có mã vào hàng chờ';
  raise notice '3. Giáo viên nạp file mẫu: OK';
end $$;
commit;

-- 4. Giáo viên lớp khác: không sửa được tình huống của người khác, không ghi lỗi vào lớp 5A2
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV2', true);
do $$ begin
  begin
    perform hotrotoan.nap_tinh_huong('f.xlsx', (select data from public.du_lieu_thu where ten = 'tinh_huong'));
    raise exception 'GV khác ghi đè được tình huống — SAI';
  exception when insufficient_privilege then null; end;
  begin
    perform hotrotoan.nap_loi_thuc_te('f.xlsx', (select data from public.du_lieu_thu where ten = 'loi_thuc_te'));
    raise exception 'GV 5A1 ghi được lỗi cho lớp 5A2 — SAI';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from hotrotoan.real_error_logs) = 0, 'GV 5A1 không xem sổ lỗi lớp 5A2';
  begin
    perform hotrotoan.duyet('item', array['PS-RG-1'], true);
    raise exception 'GV thường duyệt được — SAI';
  exception when insufficient_privilege then null; end;
  raise notice '4. Giáo viên lớp khác bị chặn: OK';
end $$;
commit;

-- 5. Tổ trưởng duyệt: tình huống (kéo theo mã mới), 72 câu sàng lọc, 7 thẻ linh vật
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'TT', true);
do $$ begin
  perform hotrotoan.duyet('situation', array(select id::text from hotrotoan.situations), true);
  perform hotrotoan.duyet('item', array(select id from hotrotoan.items), true);
  perform hotrotoan.duyet('mascot', array(select id from hotrotoan.mascots), true);
  assert (select review_status from hotrotoan.misconceptions where code = 'THUONG-THIEU-SO-0') = 'approved', 'duyệt tình huống thì duyệt luôn mã mới';
  raise notice '5. Tổ trưởng duyệt: OK';
end $$;
commit;

-- 6. Học sinh sau khi duyệt: thấy câu, thẻ, 4 bước hỗ trợ; vẫn không thấy đáp án, nguồn thẻ, nhóm
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.items) = 74, 'HS thấy 74 câu đã duyệt';
  assert (select count(*) from hotrotoan.item_keys) = 0, 'vẫn không thấy đáp án';
  assert (select count(*) from hotrotoan.situations) = 0, 'không đọc bảng tình huống (có đáp án sai)';
  assert (select count(*) from hotrotoan.situation_supports) = 8, 'đọc được 4 bước hỗ trợ đã duyệt';
  assert (select count(*) from hotrotoan.mascots) = 7 and (select count(*) from hotrotoan.mascot_sources) = 0, 'thấy thẻ, không thấy nguồn';
  insert into hotrotoan.student_mascots (student_id, mascot_id) values (auth.uid(), 'simon-stevin');
  begin
    insert into hotrotoan.student_mascots (student_id, mascot_id) values ('00000000-0000-0000-0000-0000000000b2', 'euclid');
    raise exception 'HS chọn linh vật hộ bạn — SAI';
  exception when insufficient_privilege then null; end;
  raise notice '6. Học sinh sau khi duyệt: OK';
end $$;
commit;

-- 7. Edge Function (service_role) ghi một phiên + câu trả lời sai
begin; set local role service_role;
insert into hotrotoan.sessions (id, student_id, class_id, kind) values ('11111111-1111-1111-1111-111111111111', :'HS1', 'c-5a2', 'screening');
insert into hotrotoan.attempts (session_id, student_id, item_id, answer, answer_norm, correct, misconception_codes, client_event_id)
values ('11111111-1111-1111-1111-111111111111', :'HS1', 'STP-SS-1', '>', '>', false, '{SO-SANH-STP-THEO-DO-DAI}', 'ev-0000001');
insert into hotrotoan.profile_sync (student_id, level, status, openedu_ref) values (:'HS1', 2, 'sent', 'ev-0000001');
commit;

-- 8. Ai xem được kết quả của HS1
begin; set local role authenticated;
select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin assert (select count(*) from hotrotoan.attempts) = 1, 'em xem được bài mình'; end $$;
select set_config('request.jwt.claim.sub', :'HS2', true);
do $$ begin assert (select count(*) from hotrotoan.attempts) = 0, 'bạn khác lớp không xem được'; end $$;
select set_config('request.jwt.claim.sub', :'GV1', true);
do $$ begin
  assert (select count(*) from hotrotoan.attempts) = 1, 'GV của lớp xem được';
  assert (select so_hoc_sinh from hotrotoan.sai_lam_cua_lop('c-5a2') where misconception_code = 'SO-SANH-STP-THEO-DO-DAI') = 1, 'bảng sai lầm của lớp';
end $$;
select set_config('request.jwt.claim.sub', :'GV2', true);
do $$ begin
  assert (select count(*) from hotrotoan.attempts) = 0, 'GV lớp khác không xem được';
  begin perform * from hotrotoan.sai_lam_cua_lop('c-5a2'); raise exception 'GV lớp khác xem bảng sai lầm — SAI';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub', :'PH1', true);
do $$ begin assert (select count(*) from hotrotoan.attempts) = 1, 'phụ huynh xem được (mặc định bật)'; end $$;
commit;

-- 9. Công tắc 3 tầng
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV2', true);
do $$ begin
  begin
    insert into hotrotoan.settings (scope, scope_id, write_level2) values ('class', 'c-5a2', false);
    raise exception 'GV 5A1 đổi công tắc lớp 5A2 — SAI';
  exception when insufficient_privilege then null; end;
end $$;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
insert into hotrotoan.settings (scope, scope_id, write_level2) values ('class', 'c-5a2', false);
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'PH1', true);
insert into hotrotoan.settings (scope, scope_id, parent_view) values ('student', :'HS1', false);
do $$ declare c hotrotoan.cong_tac; begin
  c := hotrotoan.cong_tac_cua('00000000-0000-0000-0000-0000000000b1');
  assert c.ghi_muc_1 and not c.ghi_muc_2 and not c.phu_huynh_xem, 'lớp tắt mức 2, phụ huynh tắt xem: ' || c::text;
  assert (hotrotoan.cong_tac_cua('00000000-0000-0000-0000-0000000000b2')).ghi_muc_2, 'lớp 5A1 vẫn bật mức 2';
  assert (select count(*) from hotrotoan.attempts) = 0, 'phụ huynh tắt xem thì không xem nữa';
  assert hotrotoan.yeu_cau_go_ket_qua('00000000-0000-0000-0000-0000000000b1') = 1, 'phụ huynh bấm gỡ kết quả cũ';
end $$;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV2', true);
do $$ begin
  begin perform hotrotoan.yeu_cau_go_ket_qua('00000000-0000-0000-0000-0000000000b1'); raise exception 'GV lớp khác gỡ được — SAI';
  exception when insufficient_privilege then null; end;
end $$;
commit;

-- 10. AI: chỉ giáo viên tạo yêu cầu
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  begin insert into hotrotoan.ai_jobs (requested_by, kind, input) values (auth.uid(), 'draft_items', '{}'); raise exception 'HS gọi được AI — SAI';
  exception when insufficient_privilege then null; end;
end $$;
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
insert into hotrotoan.ai_jobs (requested_by, kind, input) values (:'GV1', 'draft_supports', '{"ma":"THUONG-THIEU-SO-0"}');
commit;

\echo 'TẤT CẢ KIỂM THỬ QUYỀN ĐỀU ĐẠT'

-- 11. Bài giao theo nhóm: em trong nhóm thấy bài, em ngoài nhóm không thấy, không ai đọc được tên nhóm
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'GV1', true);
insert into hotrotoan.groups (id, class_id, name, purpose, misconception_code) values ('22222222-2222-2222-2222-222222222222', 'c-5a2', 'Nhóm Stevin', 'remedial', 'SO-SANH-STP-THEO-DO-DAI');
insert into hotrotoan.group_members values ('22222222-2222-2222-2222-222222222222', :'HS1');
insert into hotrotoan.assignments (class_id, group_id, title, kind, item_ids) values ('c-5a2', '22222222-2222-2222-2222-222222222222', 'Ôn so sánh số thập phân', 'remedial', '{STP-SS-1,STP-SS-2}');
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub', :'HS1', true);
do $$ begin
  assert (select count(*) from hotrotoan.assignments) = 1, 'em trong nhóm thấy bài giao';
  assert (select count(*) from hotrotoan.groups) = 0, 'em không đọc bảng nhóm';
end $$;
commit;
\echo 'KIỂM THỬ NHÓM ĐẠT'
