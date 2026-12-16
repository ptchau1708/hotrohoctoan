// Sinh file dữ liệu khởi tạo cho schema hotrotoan (chưa chạy lên Supabase).
import { readFileSync, writeFileSync } from 'node:fs';
import { MA_SAI_LAM } from '../engine/ma-sai-lam.ts';
import { kiemTraCauHoi } from '../engine/nap-mau.ts';

const q = (v: unknown): string => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const qj = (v: unknown) => (v === null || v === undefined ? 'null' : `${q(JSON.stringify(v))}::jsonb`);
const qa = (a: string[]) => `array[${a.map(q).join(', ')}]::text[]`;
const goc = new URL('..', import.meta.url);
const doc = (p: string) => JSON.parse(readFileSync(new URL(p, goc), 'utf8'));

const kn = doc('data/openedu_skills.json') as Array<{ code: string }>;
const excel = doc('data/doc-excel.json') as Record<string, Array<Record<string, string>>>;
const linhVat = doc('data/linh-vat.json') as Array<Record<string, any>>;

const BAI: Record<number, string[]> = {
  3: ['T5.PS.RUT-GON', 'T5.PS.QUY-DONG-SO-SANH'], 4: ['T5.PS.THAP-PHAN-HON-SO'], 5: ['T5.PS.BON-PHEP-TINH', 'T5.PS.GIAI-TOAN'],
  6: ['T5.PS.CONG-KHAC-MAU'], 7: ['T5.PS.THAP-PHAN-HON-SO'], 9: ['T5.PS.GIAI-TOAN'], 10: ['T5.STP.DOC-VIET', 'T5.STP.CAU-TAO'],
  11: ['T5.STP.SO-SANH', 'T5.STP.SAP-XEP'], 12: ['T5.STP.SO-DO'], 13: ['T5.STP.LAM-TRON'],
  19: ['T5.STPPT.CONG-TRU', 'T5.STPPT.TINH-CHAT'], 20: ['T5.STPPT.CONG-TRU', 'T5.STPPT.TINH-CHAT'],
  21: ['T5.STPPT.NHAN', 'T5.STPPT.TINH-CHAT'], 22: ['T5.STPPT.CHIA', 'T5.STPPT.TINH-CHAT'], 23: ['T5.STPPT.NHAM-10'],
  24: ['T5.STPPT.GIAI-TOAN'], 36: ['T5.TSPT.NHAN-BIET'], 37: ['T5.TSPT.TI-LE-BAN-DO'], 38: ['T5.TSPT.TONG-HIEU-TI'],
  39: ['T5.TSPT.TONG-HIEU-TI'], 40: ['T5.TSPT.TINH-TI-SO-PT'], 41: ['T5.TSPT.GIA-TRI-PT'], 42: ['T5.TSPT.MAY-TINH'], 43: ['T5.TSPT.MAY-TINH'],
};

const s: string[] = [
  '-- Dữ liệu khởi tạo cho schema hotrotoan — sinh tự động bởi tools/sinh-seed.ts. CHƯA CHẠY LÊN SUPABASE.',
  '-- Chạy sau file 20261209000000_hotrotoan_schema.sql, bằng khóa service_role (hoặc trong SQL editor).',
  'begin;', '',
  '-- Công tắc cả trường: mặc định ghi cả mức 1 và mức 2 vào hồ sơ OPEN-EDU, phụ huynh được xem',
  "insert into hotrotoan.settings (scope, scope_id, write_level1, write_level2, parent_view) values ('school', 'school', true, true, true) on conflict do nothing;", '',
  '-- Bài SGK Toán 5 KNTT (1–75); tên bài để trống, thầy/cô bổ sung. Mã kĩ năng theo bảng ánh xạ ở mục 4.1 kế hoạch.',
];
for (let i = 1; i <= 75; i++) s.push(`insert into hotrotoan.kntt_lessons (id, skill_codes) values (${i}, ${qa(BAI[i] ?? [])}) on conflict (id) do update set skill_codes = excluded.skill_codes;`);

s.push('', '-- 27 mã sai lầm: 17 mã của OPEN-EDU (đã duyệt) + 10 mã đề xuất (chờ tổ chuyên môn duyệt)');
for (const m of MA_SAI_LAM) {
  const ten = m.moTa.split(/[(:.]/)[0].trim().slice(0, 80);
  s.push(`insert into hotrotoan.misconceptions (code, origin, name, description, kid_hint, skill_code, review_status) values (${q(m.ma)}, ${q(m.trangThai === 'co-san' ? 'openedu' : 'proposed')}, ${q(ten)}, ${q(m.moTa)}, ${q(m.goiYHS)}, ${q(m.kiNang)}, ${q(m.trangThai === 'co-san' ? 'approved' : 'pending')}) on conflict (code) do nothing;`);
}

s.push('', '-- 7 nhà toán học (danh sách đã duyệt; nội dung thẻ là bản nháp → chờ duyệt)');
for (const v of linhVat) {
  s.push(`insert into hotrotoan.mascots (id, name, years, origin, topics, highlight, path_to_fame, contribution, folk_tale, lesson_for_kid, mini_challenge, sort_order, status) values (${q(v.id)}, ${q(v.name)}, ${q(v.years)}, ${q(v.origin)}, ${qa(v.topics)}, ${q(v.highlight)}, ${q(v.path)}, ${q(v.contribution)}, ${q(v.folk)}, ${q(v.lesson)}, ${q(v.challenge)}, ${v.sort}, 'pending') on conflict (id) do nothing;`);
  s.push(`insert into hotrotoan.mascot_sources (mascot_id, source) values (${q(v.id)}, ${q(v.source)}) on conflict do nothing;`);
}

s.push('', '-- 72 câu sàng lọc (chờ duyệt) — từ file templates/72-cau-sang-loc-lop5.xlsx qua đúng bộ kiểm tra nạp');
const dm = { kiNang: new Set(kn.map((k) => k.code)), maSaiLam: new Map(MA_SAI_LAM.map((m) => [m.ma, m.trangThai] as const)) };
const kq = kiemTraCauHoi(excel['72-cau-sang-loc-lop5.xlsx|Câu hỏi'], dm);
if (kq.loi.length) throw new Error('File 72 câu còn lỗi: ' + JSON.stringify(kq.loi.slice(0, 3)));
const KIND: Record<string, string> = { 'Trắc nghiệm': 'mcq', 'Điền dấu': 'compare', 'Sắp xếp': 'order', 'Điền đáp án': 'fill' };
for (const c of kq.hopLe) {
  const opts = (c.openEdu.payload as { options?: Array<{ id: string; text: string }> }).options?.map((o) => ({ id: o.id, text: o.text })) ?? null;
  const bai = c.bai ? Number(/\d+/.exec(c.bai)![0]) : null;
  s.push(`insert into hotrotoan.items (id, skill_code, lesson_id, level, purpose, kind, stem, unit, options, status, note) values (${q(c.ma)}, ${q(c.kiNang)}, ${bai ?? 'null'}, ${c.muc}, 'screening', ${q(KIND[c.kieu])}, ${q(c.deBai)}, ${q(c.donVi)}, ${qj(opts)}, 'pending', null) on conflict (id) do nothing;`);
  s.push(`insert into hotrotoan.item_keys (item_id, correct_answer, engine_kind, engine_params, openedu_type, openedu_key) values (${q(c.ma)}, ${q(c.dapAnDung)}, ${q(c.may?.dang)}, ${qj(c.may)}, ${q(c.openEdu.type)}, ${qj(c.openEdu.key)}) on conflict do nothing;`);
  for (const d of c.dapAnSai) s.push(`insert into hotrotoan.item_distractors (item_id, answer, answer_norm, misconception_code, source, note) values (${q(c.ma)}, ${q(d.dapAn)}, ${q(d.dapAnChuan)}, ${q(d.ma)}, ${q(d.nguon === 'may' ? 'engine' : 'teacher')}, ${q(d.ghiChu)}) on conflict do nothing;`);
}
s.push('', 'commit;', '');
writeFileSync(new URL('sql/20261209000100_hotrotoan_seed.sql', goc), s.join('\n'));
console.log('seed:', s.length, 'dòng;', kq.hopLe.length, 'câu');
