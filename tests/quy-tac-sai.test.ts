// Bộ kiểm thử bộ quy tắc sai. Chạy: node --experimental-strip-types --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  type CauHoi, giaiDung, duDoanSai, chanDoan, xuatOpenEdu, chuanHoaOpenEdu, QUY_TAC,
} from '../engine/quy-tac-sai.ts';
import { MA_SAI_LAM, MA_CO_SAN } from '../engine/ma-sai-lam.ts';
import { readFileSync } from 'node:fs';

/** Bảng "đáp án sai → mã" rút gọn cho dễ đọc trong kiểm thử. */
const bangSai = (c: CauHoi) => Object.fromEntries(duDoanSai(c).map((d) => [d.dapAn.viet, [d.ma, ...d.maKhac].join('+')]));

/* ---------- 0. Danh mục mã khớp OPEN-EDU ---------- */
test('17 mã có sẵn khớp đúng bảng v2.misconceptions của OPEN-EDU (chép nguyên văn)', () => {
  const oe = JSON.parse(readFileSync(new URL('../data/openedu_misconceptions.json', import.meta.url), 'utf8')) as Array<{ code: string; text: string; skill_code: string }>;
  assert.equal(MA_CO_SAN.size, 17);
  for (const r of oe) {
    const m = MA_SAI_LAM.find((x) => x.ma === r.code);
    assert.ok(m, `thiếu mã ${r.code}`);
    assert.equal(m!.trangThai, 'co-san');
    assert.equal(m!.moTa, r.text, `mô tả lệch: ${r.code}`);
    assert.equal(m!.kiNang, r.skill_code, `kĩ năng lệch: ${r.code}`);
  }
  assert.equal(MA_SAI_LAM.filter((m) => m.trangThai === 'de-xuat').length, 10);
});
test('mỗi mã trong danh mục đều có ít nhất một quy tắc, và ngược lại', () => {
  const coQuyTac = new Set(QUY_TAC.map((q) => q.ma));
  for (const m of MA_SAI_LAM) assert.ok(coQuyTac.has(m.ma), `chưa có quy tắc cho ${m.ma}`);
  for (const q of QUY_TAC) assert.ok(MA_SAI_LAM.some((m) => m.ma === q.ma), `quy tắc lạ ${q.ma}`);
});

/* ---------- 1. Từng quy tắc với ví dụ tính tay ---------- */
test('Phân số: cộng khác mẫu 1/2 + 1/3', () => {
  const c: CauHoi = { dang: 'ps_cong_tru', a: 1, b: 2, c: 1, d: 3, phep: '+' };
  assert.equal(giaiDung(c).viet, '5/6');
  assert.deepEqual(bangSai(c), {
    '2/5': 'CONG-TU-CONG-MAU',
    '2/3': 'KHONG-QUY-DONG',
    '2/2': 'KHONG-QUY-DONG',
    '2/6': 'QUY-DONG-CHI-NHAN-MAU',
  });
});
test('Phân số: trừ khác mẫu 3/4 − 1/2', () => {
  const c: CauHoi = { dang: 'ps_cong_tru', a: 3, b: 4, c: 1, d: 2, phep: '-' };
  assert.equal(giaiDung(c).viet, '1/4');
  const b = bangSai(c);
  assert.equal(b['2/2'], 'CONG-TU-CONG-MAU+KHONG-QUY-DONG'); // (3−1)/(4−2) và (3−1)/2 trùng nhau
  assert.equal(b['2/4'], 'KHONG-QUY-DONG+QUY-DONG-CHI-NHAN-MAU');
  assert.equal(b['2/8'], undefined); // 2/8 = 1/4 trùng đáp án đúng → tự loại, không "nhận oan"
});
test('Phân số: so sánh 2/3 và 3/5 — hai mã cùng ra dấu <', () => {
  const c: CauHoi = { dang: 'ps_so_sanh', a: 2, b: 3, c: 3, d: 5 };
  assert.equal(giaiDung(c).viet, '>');
  assert.deepEqual(bangSai(c), { '<': 'KHONG-QUY-DONG+PS-MAU-LON-HON-LON-HON' });
});
test('Phân số: so sánh cùng tử 3/4 và 3/8', () => {
  const c: CauHoi = { dang: 'ps_so_sanh', a: 3, b: 4, c: 3, d: 8 };
  assert.equal(giaiDung(c).viet, '>');
  assert.deepEqual(bangSai(c), { '=': 'KHONG-QUY-DONG', '<': 'PS-MAU-LON-HON-LON-HON' });
});
test('Phân số bằng nhau 2/3 = ?/9', () => {
  const c: CauHoi = { dang: 'ps_bang_nhau', a: 2, b: 3, m: 9 };
  assert.equal(giaiDung(c).viet, '6');
  assert.deepEqual(bangSai(c), { '2': 'QUY-DONG-CHI-NHAN-MAU', '8': 'CONG-CUNG-SO-TU-MAU' });
});
test('Rút gọn 24/36 — rút chưa hết', () => {
  const c: CauHoi = { dang: 'ps_rut_gon', a: 24, b: 36 };
  assert.equal(giaiDung(c).viet, '2/3');
  assert.deepEqual(bangSai(c), { '12/18': 'RUT-GON-CHUA-TOI-GIAN', '4/6': 'RUT-GON-CHUA-TOI-GIAN' });
  assert.deepEqual(duDoanSai({ dang: 'ps_rut_gon', a: 6, b: 9 }), []); // ƯCLN là số nguyên tố → không có bước dở dang
});
test('Chia phân số 2/3 : 4/5', () => {
  const c: CauHoi = { dang: 'ps_chia', a: 2, b: 3, c: 4, d: 5 };
  assert.equal(giaiDung(c).viet, '5/6');
  assert.deepEqual(bangSai(c), { '8/15': 'CHIA-PS-KHONG-DAO', '12/10': 'CHIA-PS-KHONG-DAO' });
});
test('Hỗn số 2 1/3 ra phân số', () => {
  const c: CauHoi = { dang: 'hon_so_ra_ps', w: 2, a: 1, b: 3 };
  assert.equal(giaiDung(c).viet, '7/3');
  assert.deepEqual(bangSai(c), { '3/3': 'HON-SO-DOI-SAI', '5/3': 'HON-SO-DOI-SAI' });
});
test('So sánh số thập phân 0,25 và 0,3', () => {
  const c: CauHoi = { dang: 'stp_so_sanh', x: '0,25', y: '0,3' };
  assert.equal(giaiDung(c).viet, '<');
  assert.deepEqual(bangSai(c), { '>': 'SO-SANH-STP-THEO-DO-DAI' });
  assert.deepEqual(bangSai({ dang: 'stp_so_sanh', x: '0,7', y: '0,65' }), { '<': 'SO-SANH-STP-THEO-DO-DAI' });
  assert.deepEqual(bangSai({ dang: 'stp_so_sanh', x: '0,5', y: '0,50' }), { '<': 'SO-SANH-STP-THEO-DO-DAI' });
  assert.deepEqual(bangSai({ dang: 'stp_so_sanh', x: '3,2', y: '2,9' }), {}); // khác phần nguyên → không sai kiểu này
});
test('Sắp xếp 0,5; 0,45; 0,6', () => {
  const c: CauHoi = { dang: 'stp_sap_xep', cacSo: ['0,5', '0,45', '0,6'] };
  assert.equal(giaiDung(c).viet, '0,45; 0,5; 0,6');
  assert.deepEqual(bangSai(c), { '0,5; 0,6; 0,45': 'SO-SANH-STP-THEO-DO-DAI' });
});
test('Cộng số thập phân không thẳng dấu phẩy', () => {
  assert.equal(giaiDung({ dang: 'stp_cong_tru', x: '3,5', y: '1,25', phep: '+' }).viet, '4,75');
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '3,5', y: '1,25', phep: '+' }), { '1,6': 'STP-KHONG-THANG-DAU-PHAY' });
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '5', y: '0,3', phep: '+' }), { '0,8': 'STP-KHONG-THANG-DAU-PHAY' });
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '7,25', y: '2,5', phep: '-' }), { '7': 'STP-KHONG-THANG-DAU-PHAY' }); // 725 − 25 = 700 → 7,00
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '2,4', y: '1,3', phep: '+' }), {}); // cùng số chữ số thập phân
});
test('Nhân số thập phân sai dấu phẩy', () => {
  const c: CauHoi = { dang: 'stp_nhan', x: '2,5', y: '0,12' };
  assert.equal(giaiDung(c).viet, '0,3');
  assert.deepEqual(bangSai(c), { '3': 'STP-NHAN-SAI-DAU-PHAY', '30': 'STP-NHAN-SAI-DAU-PHAY' });
  assert.deepEqual(bangSai({ dang: 'stp_nhan', x: '1,2', y: '0,3' }), { '3,6': 'STP-NHAN-SAI-DAU-PHAY' });
});
test('Nhân nhẩm với 10, 100 — viết thêm 0', () => {
  const c: CauHoi = { dang: 'stp_nhan_chia_10', x: '2,5', k: 1, phep: 'x' };
  assert.equal(giaiDung(c).viet, '25');
  assert.deepEqual(bangSai(c), { '2,50': 'NHAN-10-THEM-0-STP' });
  assert.deepEqual(bangSai({ dang: 'stp_nhan_chia_10', x: '37', k: 2, phep: 'x' }), {}); // số tự nhiên thêm 0 là đúng
});
test('Chia nhẩm cho 100 — dời dấu phẩy sai', () => {
  const c: CauHoi = { dang: 'stp_nhan_chia_10', x: '34,5', k: 2, phep: ':' };
  assert.equal(giaiDung(c).viet, '0,345');
  assert.deepEqual(bangSai(c), { '3450': 'STP-THUONG-SAI-DAU-PHAY', '0,0345': 'STP-THUONG-SAI-DAU-PHAY', '3,45': 'STP-THUONG-SAI-DAU-PHAY' });
});
test('Chia cho số thập phân 4,5 : 0,5', () => {
  const c: CauHoi = { dang: 'stp_chia', x: '4,5', y: '0,5' };
  assert.equal(giaiDung(c).viet, '9');
  assert.deepEqual(bangSai(c), { '0,9': 'STP-CHIA-QUEN-DOI-PHAY+STP-THUONG-SAI-DAU-PHAY', '90': 'STP-THUONG-SAI-DAU-PHAY' });
});
test('Làm tròn: cắt bỏ và sai hàng', () => {
  const c: CauHoi = { dang: 'stp_lam_tron', x: '3,46', chuSo: 1 };
  assert.equal(giaiDung(c).viet, '3,5');
  assert.deepEqual(bangSai(c), { '3,4': 'LAM-TRON-CAT-BO', '3': 'STP-LAM-TRON-SAI-HANG' });
  const d: CauHoi = { dang: 'stp_lam_tron', x: '5,6782', chuSo: 2 };
  assert.equal(giaiDung(d).viet, '5,68');
  assert.deepEqual(bangSai(d), { '5,67': 'LAM-TRON-CAT-BO', '5,678': 'STP-LAM-TRON-SAI-HANG', '5,7': 'STP-LAM-TRON-SAI-HANG' });
  assert.deepEqual(bangSai({ dang: 'stp_lam_tron', x: '7,32', chuSo: 0 }), { '7,3': 'STP-LAM-TRON-SAI-HANG' }); // chữ số liền sau < 5: cắt bỏ trùng đáp án đúng nên không có LAM-TRON-CAT-BO
  assert.equal(giaiDung({ dang: 'stp_lam_tron', x: '2,95', chuSo: 1 }).viet, '3,0'); // nhớ sang phần nguyên
});
test('Giá trị chữ số 7 trong 3,475', () => {
  const c: CauHoi = { dang: 'gia_tri_chu_so', x: '3,475', chuSo: '7' };
  assert.equal(giaiDung(c).viet, '0,07');
  assert.deepEqual(bangSai(c), { '7': 'GIA-TRI-CHU-SO-NHAM-HANG', '0,7': 'GIA-TRI-CHU-SO-NHAM-HANG', '0,007': 'GIA-TRI-CHU-SO-NHAM-HANG' });
  assert.equal(giaiDung({ dang: 'gia_tri_chu_so', x: '52,9', chuSo: '5' }).viet, '50');
  assert.throws(() => giaiDung({ dang: 'gia_tri_chu_so', x: '3,33', chuSo: '3' }));
});
test('Viết số thập phân từ các hàng: 3 đơn vị, 7 phần trăm', () => {
  const c: CauHoi = { dang: 'viet_stp_tu_hang', hang: { '0': 3, '-2': 7 } };
  assert.equal(giaiDung(c).viet, '3,07');
  assert.deepEqual(bangSai(c), { '3,7': 'GIA-TRI-CHU-SO-NHAM-HANG' });
});
test('Đổi đơn vị: 1 tạ = ? kg; 3 m² = ? dm²; 2 ha = ? m²', () => {
  const ta: CauHoi = { dang: 'doi_don_vi', giaTri: '1', tu: 'tạ', sang: 'kg' };
  assert.equal(giaiDung(ta).viet, '100');
  assert.deepEqual(bangSai(ta), { '10': 'DOI-DON-VI-SAI-HE-SO', '1000': 'DOI-DON-VI-SAI-HE-SO' });
  const m2: CauHoi = { dang: 'doi_don_vi', giaTri: '3', tu: 'm²', sang: 'dm²' };
  assert.equal(giaiDung(m2).viet, '300');
  assert.deepEqual(bangSai(m2), { '30': 'DOI-DON-VI-SAI-HE-SO', '30000': 'DOI-DON-VI-SAI-HE-SO' });
  const ha: CauHoi = { dang: 'doi_don_vi', giaTri: '2', tu: 'ha', sang: 'm2' };
  assert.equal(giaiDung(ha).viet, '20000');
  assert.deepEqual(bangSai(ha), { '200': 'DOI-DON-VI-SAI-HE-SO', '2000000': 'DOI-DON-VI-SAI-HE-SO' });
  const dm3: CauHoi = { dang: 'doi_don_vi', giaTri: '2,5', tu: 'dm³', sang: 'cm³' };
  assert.equal(giaiDung(dm3).viet, '2500');
  assert.deepEqual(bangSai(dm3), { '25': 'DOI-DON-VI-SAI-HE-SO', '2500000': 'DOI-DON-VI-SAI-HE-SO' });
  assert.equal(giaiDung({ dang: 'doi_don_vi', giaTri: '450', tu: 'g', sang: 'kg' }).viet, '0,45');
});
test('Số đo ra số thập phân: 3 m 5 cm = ? m (ví dụ trong chính mô tả mã OPEN-EDU)', () => {
  const c: CauHoi = { dang: 'so_do_ra_stp', lon: 3, donViLon: 'm', nho: 5, donViNho: 'cm' };
  assert.equal(giaiDung(c).viet, '3,05');
  assert.deepEqual(bangSai(c), { '3,5': 'DOI-DON-VI-SAI-HE-SO' });
  assert.deepEqual(bangSai({ dang: 'so_do_ra_stp', lon: 4, donViLon: 'kg', nho: 25, donViNho: 'g' }), { '4,25': 'DOI-DON-VI-SAI-HE-SO' });
});
test('Phần trăm: 20% của 150 (ví dụ trong mô tả mã OPEN-EDU)', () => {
  const c: CauHoi = { dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'cua' };
  assert.equal(giaiDung(c).viet, '30');
  assert.deepEqual(bangSai(c), { '170': 'PHAN-TRAM-CONG-THANG', '130': 'PHAN-TRAM-CONG-THANG' });
  const tang: CauHoi = { dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'tang' };
  assert.equal(giaiDung(tang).viet, '180');
  assert.deepEqual(bangSai(tang), { '170': 'PHAN-TRAM-CONG-THANG', '30': 'PT-CHI-TIM-PHAN-TANG-GIAM' });
  const giam: CauHoi = { dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'giam' };
  assert.equal(giaiDung(giam).viet, '120');
  assert.deepEqual(bangSai(giam), { '130': 'PHAN-TRAM-CONG-THANG', '30': 'PT-CHI-TIM-PHAN-TANG-GIAM' });
});
test('Tỉ số phần trăm: 15 là bao nhiêu phần trăm của 60', () => {
  const c: CauHoi = { dang: 'ti_so_pt', a: '15', b: '60' };
  assert.equal(giaiDung(c).viet, '25%');
  assert.deepEqual(bangSai(c), { '0,25': 'PHAN-TRAM-QUEN-NHAN-100', '400%': 'PT-KHAC-CO-SO' });
});
test('Tổng – hiệu: tổng 50, hiệu 10, hỏi số lớn', () => {
  const c: CauHoi = { dang: 'tong_hieu', tong: 50, hieu: 10, hoi: 'lon' };
  assert.equal(giaiDung(c).viet, '30');
  assert.deepEqual(bangSai(c), { '20': 'TONG-HIEU-NHAM-SO', '60': 'TONG-HIEU-NHAM-SO', '40': 'TONG-HIEU-NHAM-SO' });
});
test('Tổng – tỉ và hiệu – tỉ', () => {
  const tt: CauHoi = { dang: 'tong_ti', tong: 60, m: 2, n: 3, hoi: 'be' };
  assert.equal(giaiDung(tt).viet, '24');
  assert.deepEqual(bangSai(tt), { '36': 'TI-SO-DAO-THU-TU', '40': 'TONG-TI-QUEN-TONG-PHAN', '120': 'TONG-TI-QUEN-TONG-PHAN' });
  const ht: CauHoi = { dang: 'hieu_ti', hieu: 20, m: 2, n: 3, hoi: 'be' };
  assert.equal(giaiDung(ht).viet, '40');
  assert.deepEqual(bangSai(ht), { '60': 'TI-SO-DAO-THU-TU', '8': 'TONG-TI-QUEN-TONG-PHAN' });
});
test('Tỉ số của 3 và 4', () => {
  const c: CauHoi = { dang: 'ti_so', a: 3, b: 4 };
  assert.equal(giaiDung(c).viet, '3/4');
  assert.deepEqual(bangSai(c), { '4/3': 'TI-SO-DAO-THU-TU' });
});
test('Tỉ lệ bản đồ 1 : 1 000 000, đoạn 5 cm → km', () => {
  const c: CauHoi = { dang: 'ti_le_ban_do', tiLe: 1000000, doDaiCm: '5', sang: 'km' };
  assert.equal(giaiDung(c).viet, '50');
  assert.deepEqual(bangSai(c), { '5000000': 'TI-LE-BD-QUEN-DOI-DV', '500': 'TI-LE-BD-QUEN-DOI-DV', '5': 'TI-LE-BD-QUEN-DOI-DV' });
});

/* ---------- 2. Chẩn đoán câu trả lời học sinh gõ ---------- */
test('Chẩn đoán: nhận đúng, nhận sai có mã, nhận sai chưa có trong ngân hàng, không đọc được', () => {
  const c: CauHoi = { dang: 'ps_cong_tru', a: 1, b: 2, c: 1, d: 3, phep: '+' };
  assert.equal(chanDoan(c, '5/6').dung, true);
  assert.equal(chanDoan(c, '10/12').dung, true); // phân số bằng nhau vẫn đúng
  assert.equal(chanDoan(c, ' 2 / 5 ').ma[0], 'CONG-TU-CONG-MAU');
  assert.deepEqual(chanDoan(c, '1').ma, ['KHONG-QUY-DONG']); // 2/2 viết gọn thành 1
  const la = chanDoan(c, '7/9');
  assert.equal(la.dung, false); assert.equal(la.docDuoc, true); assert.deepEqual(la.ma, []);
  assert.equal(chanDoan(c, 'em không biết').docDuoc, false);
});
test('Chẩn đoán rút gọn: phân số bằng nhưng chưa tối giản vẫn là sai', () => {
  const c: CauHoi = { dang: 'ps_rut_gon', a: 24, b: 36 };
  assert.equal(chanDoan(c, '2/3').dung, true);
  for (const t of ['12/18', '4/6', '8/12', '24/36']) assert.deepEqual(chanDoan(c, t).ma, ['RUT-GON-CHUA-TOI-GIAN'], t);
});
test('Chẩn đoán số thập phân: dấu phẩy, dấu chấm, đơn vị kèm theo, dấu %', () => {
  const c: CauHoi = { dang: 'stp_cong_tru', x: '3,5', y: '1,25', phep: '+' };
  assert.equal(chanDoan(c, '4,75').dung, true);
  assert.equal(chanDoan(c, '4.75').dung, true);
  assert.equal(chanDoan(c, '4,750 m').dung, true);
  assert.deepEqual(chanDoan(c, '1,60').ma, ['STP-KHONG-THANG-DAU-PHAY']);
  const p: CauHoi = { dang: 'ti_so_pt', a: '15', b: '60' };
  assert.equal(chanDoan(p, '25').dung, true);
  assert.equal(chanDoan(p, '25 %').dung, true);
  assert.deepEqual(chanDoan(p, '0,25%').ma, ['PHAN-TRAM-QUEN-NHAN-100']);
});
test('Chẩn đoán so sánh, sắp xếp, tỉ số, hỗn số', () => {
  assert.deepEqual(chanDoan({ dang: 'stp_so_sanh', x: '0,25', y: '0,3' }, 'lớn hơn').ma, ['SO-SANH-STP-THEO-DO-DAI']);
  assert.equal(chanDoan({ dang: 'stp_so_sanh', x: '0,25', y: '0,3' }, '<').dung, true);
  assert.deepEqual(chanDoan({ dang: 'stp_sap_xep', cacSo: ['0,5', '0,45', '0,6'] }, '0,5 ; 0,6 ; 0,45').ma, ['SO-SANH-STP-THEO-DO-DAI']);
  assert.equal(chanDoan({ dang: 'stp_sap_xep', cacSo: ['0,5', '0,45', '0,6'] }, '0,45 < 0,5 < 0,6').dung, true);
  assert.deepEqual(chanDoan({ dang: 'ti_so', a: 3, b: 4 }, '4 : 3').ma, ['TI-SO-DAO-THU-TU']);
  assert.equal(chanDoan({ dang: 'ti_so', a: 3, b: 4 }, '3:4').dung, true);
  assert.equal(chanDoan({ dang: 'hon_so_ra_ps', w: 2, a: 1, b: 3 }, '2 1/3').dung, true);
});

/* ---------- 3. Xuất sang OPEN-EDU ---------- */
// Mô phỏng đúng cách OPEN-EDU tra mã cho SHORT_ANSWER (observe.ts → detectMisconceptions)
const traMaOpenEdu = (misconceptions: Record<string, string>, text: string) => {
  const g = chuanHoaOpenEdu(text);
  return Object.entries(misconceptions).filter(([k]) => chuanHoaOpenEdu(k) === g).map(([, v]) => v);
};
test('Xuất điền đáp án: OPEN-EDU tra ra đúng mã; chỉ gửi mã có sẵn', () => {
  const c: CauHoi = { dang: 'ps_cong_tru', a: 1, b: 2, c: 1, d: 3, phep: '+' };
  const x = xuatOpenEdu(c);
  assert.equal(x.type, 'SHORT_ANSWER');
  assert.deepEqual(x.key.accepted, ['5/6']);
  assert.deepEqual(traMaOpenEdu(x.key.misconceptions, '2/5'), ['CONG-TU-CONG-MAU']);
  assert.deepEqual(traMaOpenEdu(x.key.misconceptions, '1/3'), ['QUY-DONG-CHI-NHAN-MAU']); // 2/6 rút gọn
  assert.deepEqual(traMaOpenEdu(x.key.misconceptions, '5/6'), []);
  const chia: CauHoi = { dang: 'stp_chia', x: '4,5', y: '0,5' };
  assert.deepEqual(xuatOpenEdu(chia).key.misconceptions, {}); // cả 2 mã đều là mã đề xuất
  assert.equal(xuatOpenEdu(chia, { choPhepMaDeXuat: true }).key.misconceptions['0.9'], 'STP-CHIA-QUEN-DOI-PHAY');
});
test('Xuất số thập phân: khóa đã chuẩn hóa như OPEN-EDU (0,5 → 0.5)', () => {
  const x = xuatOpenEdu({ dang: 'so_do_ra_stp', lon: 3, donViLon: 'm', nho: 5, donViNho: 'cm' });
  assert.deepEqual(x.key.misconceptions, { '3.5': 'DOI-DON-VI-SAI-HE-SO' });
  assert.deepEqual(traMaOpenEdu(x.key.misconceptions, '3,5 m'), ['DOI-DON-VI-SAI-HE-SO']);
});
test('Xuất trắc nghiệm, so sánh, sắp xếp', () => {
  const tn = xuatOpenEdu({ dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'cua' }, { kieu: 'MCQ' });
  const opts = tn.payload.options as Array<{ id: string; text: string; misconception?: string }>;
  assert.equal(opts.length, 3);
  assert.equal(opts.find((o) => o.id === tn.key.correct)!.text, '30');
  assert.equal(new Set(opts.map((o) => o.text)).size, opts.length);
  for (const o of opts) if (o.id !== tn.key.correct) assert.equal(tn.key.misconceptions[o.id], 'PHAN-TRAM-CONG-THANG');
  const ss = xuatOpenEdu({ dang: 'ps_so_sanh', a: 3, b: 4, c: 3, d: 8 });
  assert.equal(ss.type, 'MCQ'); assert.equal(ss.key.correct, 'gt');
  assert.deepEqual(ss.key.misconceptions, { eq: 'KHONG-QUY-DONG', lt: 'PS-MAU-LON-HON-LON-HON' });
  const sx = xuatOpenEdu({ dang: 'stp_sap_xep', cacSo: ['0,5', '0,45', '0,6'] });
  assert.equal(sx.type, 'ORDERING');
  assert.deepEqual(sx.key.order, ['b', 'a', 'c']);
  assert.deepEqual(sx.key.misconceptions, { 'a,c,b': 'SO-SANH-STP-THEO-DO-DAI' });
});

/* ---------- 4. Tính chất chung (chạy trên nhiều câu sinh ngẫu nhiên có hạt giống) ---------- */
function* cauNgauNhien(n: number): Generator<CauHoi> {
  let s = 20261209;
  const r = (a: number, b: number) => { s = (s * 1103515245 + 12345) >>> 0; return a + (s % (b - a + 1)); };
  const stp = () => { const k = r(0, 3); const v = r(1, 9999); return (v / 10 ** k).toFixed(k).replace('.', ','); };
  for (let i = 0; i < n; i++) {
    const b = r(2, 12), d = r(2, 12);
    yield { dang: 'ps_cong_tru', a: r(1, b - 1), b, c: r(1, d - 1), d, phep: '+' };
    yield { dang: 'ps_so_sanh', a: r(1, b), b, c: r(1, d), d };
    yield { dang: 'ps_rut_gon', a: r(2, 60), b: r(61, 120) };
    yield { dang: 'ps_chia', a: r(1, 9), b: r(2, 9), c: r(1, 9), d: r(2, 9) };
    yield { dang: 'stp_so_sanh', x: stp(), y: stp() };
    yield { dang: 'stp_cong_tru', x: stp(), y: stp(), phep: '+' };
    yield { dang: 'stp_nhan', x: stp(), y: stp() };
    yield { dang: 'stp_lam_tron', x: stp(), chuSo: r(0, 2) };
    yield { dang: 'stp_nhan_chia_10', x: stp(), k: r(1, 3), phep: r(0, 1) ? 'x' : ':' };
    yield { dang: 'pt_cua_mot_so', n: String(r(1, 40) * 10), p: String(r(1, 19) * 5), kieu: (['cua', 'tang', 'giam'] as const)[r(0, 2)] };
    yield { dang: 'tong_hieu', tong: r(20, 200) * 2, hieu: r(1, 9) * 2, hoi: r(0, 1) ? 'lon' : 'be' };
  }
}
test('Tính chất: không đáp án sai nào trùng đáp án đúng; mỗi dự đoán đều được chẩn đoán lại đúng mã', () => {
  let dem = 0;
  for (const c of cauNgauNhien(300)) {
    const dung = giaiDung(c);
    assert.equal(chanDoan(c, dung.viet).dung, true, `${JSON.stringify(c)} không nhận đáp án đúng ${dung.viet}`);
    for (const d of duDoanSai(c)) {
      dem++;
      const kq = chanDoan(c, d.dapAn.viet);
      assert.equal(kq.dung, false, `${JSON.stringify(c)}: ${d.dapAn.viet} bị coi là đúng`);
      assert.ok(kq.ma.includes(d.ma), `${JSON.stringify(c)}: ${d.dapAn.viet} không ra mã ${d.ma}`);
    }
    const x = xuatOpenEdu(c, { choPhepMaDeXuat: true });
    for (const a of (x.key.accepted as string[] | undefined) ?? []) assert.deepEqual(traMaOpenEdu(x.key.misconceptions, a), [], 'đáp án đúng bị gắn mã sai');
  }
  assert.ok(dem > 1000, `mới kiểm ${dem} dự đoán`);
});

/* ---------- 5. Biểu thức nhiều bước (tính thuận tiện): đoán sai ở từng bước, kể cả bước đầu ---------- */
test('Tính thuận tiện 2,75 + 4,6 + 7,25: sai ở bước đầu theo cả hai cách tính', () => {
  const c: CauHoi = { dang: 'bieu_thuc', bieuThuc: '2,75 + 4,6 + 7,25', thuanTien: '(2,75 + 7,25) + 4,6' };
  assert.equal(giaiDung(c).viet, '14,6');
  const ds = duDoanSai(c);
  assert.deepEqual(bangSai(c), {
    '10,46': 'STP-KHONG-THANG-DAU-PHAY', // bước 1 lần lượt: 2,75 + 4,6 đặt lệch → 3,21
    '13,7': 'STP-TACH-PHAN-NGUYEN', // bước 1 thuận tiện: 2,75 + 7,25 = 9,100
    '5,6': 'STP-KHONG-THANG-DAU-PHAY', // bước 2 thuận tiện: 10 + 4,6 đặt lệch
  });
  assert.match(ds[0].ghiChu, /^Bước 1/);
  assert.match(ds[1].ghiChu, /^Bước 1/);
  assert.deepEqual(chanDoan(c, '13,7').ma, ['STP-TACH-PHAN-NGUYEN']);
});
test('Tính thuận tiện 4,7 × 2,5 + 4,7 × 7,5 và 1,25 × 3,6 × 8', () => {
  const a: CauHoi = { dang: 'bieu_thuc', bieuThuc: '4,7 × 2,5 + 4,7 × 7,5', thuanTien: '4,7 × (2,5 + 7,5)' };
  assert.equal(giaiDung(a).viet, '47');
  assert.deepEqual(bangSai(a), {
    '152,75': 'STP-NHAN-SAI-DAU-PHAY', '42,77': 'STP-TACH-PHAN-NGUYEN', '364,25': 'STP-NHAN-SAI-DAU-PHAY',
    '40,7': 'STP-TACH-PHAN-NGUYEN', // bước 2 thuận tiện: 4,7 × 10 = 40,70
    '4,7': 'NHAN-10-THEM-0-STP',
    '46,1': 'STP-TACH-PHAN-NGUYEN', // bước 3 lần lượt: 11,75 + 35,25 = 46,100
  });
  const b: CauHoi = { dang: 'bieu_thuc', bieuThuc: '1,25 × 3,6 × 8', thuanTien: '(1,25 × 8) × 3,6' };
  assert.equal(giaiDung(b).viet, '36');
  assert.deepEqual(bangSai(b), {
    '360': 'STP-NHAN-SAI-DAU-PHAY', '3600': 'STP-NHAN-SAI-DAU-PHAY', // bước 1 lần lượt: 1,25 × 3,6
    '29,52': 'STP-TACH-PHAN-NGUYEN', // bước 1 thuận tiện: 1,25 × 8 = 8,200
    '32,4': 'STP-TACH-PHAN-NGUYEN', // bước 2 lần lượt: 4,5 × 8 = 32,40
    '30,6': 'STP-TACH-PHAN-NGUYEN', '3,6': 'NHAN-10-THEM-0-STP', // bước 2 thuận tiện: 10 × 3,6
  });
  assert.throws(() => giaiDung({ dang: 'bieu_thuc', bieuThuc: '1,25 × 3,6 × 8', thuanTien: '1,25 × 8 + 3,6' }), /không bằng/);
  assert.throws(() => giaiDung({ dang: 'bieu_thuc', bieuThuc: '1,25 × (3,6', thuanTien: '1' }));
});
test('Tách phần nguyên – phần thập phân ở phép tính một bước', () => {
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '2,75', y: '7,25', phep: '+' }), { '9,100': 'STP-TACH-PHAN-NGUYEN' });
  assert.deepEqual(bangSai({ dang: 'stp_nhan', x: '1,25', y: '8' }), { '8,200': 'STP-TACH-PHAN-NGUYEN', '1000': 'STP-NHAN-SAI-DAU-PHAY' });
  assert.deepEqual(bangSai({ dang: 'stp_cong_tru', x: '2,4', y: '1,3', phep: '+' }), {}); // không tràn: cách làm này lại ra đúng
});

test('Hai mã phần trăm tách riêng: nhầm cơ sở 100% và chỉ tìm phần tăng/giảm', () => {
  const c: CauHoi = { dang: 'pt_hai_lan', n: '200000', p: '10', thuTu: 'giam-tang' };
  assert.equal(giaiDung(c).viet, '198000'); // 200 000 × 0,9 × 1,1
  assert.deepEqual(bangSai(c), { '200000': 'PT-KHAC-CO-SO', '18000': 'PT-CHI-TIM-PHAN-TANG-GIAM' });
  assert.deepEqual(chanDoan(c, '200 000').ma, ['PT-KHAC-CO-SO']);
  assert.equal(chanDoan({ dang: 'ti_so_pt', a: '15', b: '60' }, '400%').ma[0], 'PT-KHAC-CO-SO');
  assert.equal(chanDoan({ dang: 'pt_cua_mot_so', n: '150', p: '20', kieu: 'tang' }, '30').ma[0], 'PT-CHI-TIM-PHAN-TANG-GIAM');
});
