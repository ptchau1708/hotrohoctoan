// Kiểm thử bộ nạp file mẫu: đọc đúng các file Excel thật vừa dựng, và bắt được các lỗi thường gặp.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { type DanhMucNap, kiemTraCauHoi, kiemTraLoiThucTe, kiemTraTinhHuong, docNgay } from '../engine/nap-mau.ts';
import { MA_SAI_LAM } from '../engine/ma-sai-lam.ts';

const kn = JSON.parse(readFileSync(new URL('../data/openedu_skills.json', import.meta.url), 'utf8')) as Array<{ code: string }>;
const dm: DanhMucNap = { kiNang: new Set(kn.map((k) => k.code)), maSaiLam: new Map(MA_SAI_LAM.map((m) => [m.ma, m.trangThai])) };
const excel = JSON.parse(readFileSync(new URL('../data/doc-excel.json', import.meta.url), 'utf8')) as Record<string, Array<Record<string, string>>>;
const lay = (k: string) => excel[k].map((d) => ({ ...d }));
const batNap = (ds: Array<Record<string, string>>) => ds.map((d) => ({ ...d, 'Nạp?': 'Có' }));
const homNay = new Date('2026-12-09T12:00:00Z');

test('Mẫu tình huống sai: dòng Ví dụ bị bỏ qua; bật Nạp thì cả 2 dòng hợp lệ, mã mới có cảnh báo chờ duyệt', () => {
  const ds = lay('Mau-nap-tinh-huong-sai.xlsx|Tình huống sai');
  const a = kiemTraTinhHuong(ds, dm);
  assert.equal(a.boQua, 2); assert.equal(a.hopLe.length, 0); assert.deepEqual(a.loi, []);
  const b = kiemTraTinhHuong(batNap(ds), dm);
  assert.deepEqual(b.loi, []);
  assert.equal(b.hopLe.length, 2);
  assert.equal(b.hopLe[0].laMaMoi, false);
  assert.equal(b.hopLe[1].laMaMoi, true);
  assert.equal(b.hopLe[1].buoc[1].doDung, 'Tiền giấy ảo');
  assert.ok(b.canhBao.some((c) => c.dong === 3 && /Mã mới THUONG-THIEU-SO-0/.test(c.thongBao)));
});
test('Mẫu tình huống sai: bắt lỗi thiếu ô, mã sai định dạng, kĩ năng lạ, gợi ý quá dài, đáp án sai trùng đáp án đúng, tên học sinh', () => {
  const goc = batNap(lay('Mau-nap-tinh-huong-sai.xlsx|Tình huống sai'))[0];
  const ds = [
    { ...goc, 'Bước 3 – Làm mẫu cùng em *': '' },
    { ...goc, 'Mã sai lầm *': 'sai lầm mới' },
    { ...goc, 'Kĩ năng OPEN-EDU *': 'T5.KHONG-CO' },
    { ...goc, 'Gợi ý ngắn cho học sinh * (≤ 150 kí tự)': 'x'.repeat(151) },
    { ...goc, 'Đáp án sai học sinh viết * (cách nhau bằng ;)': '>; <' },
    { ...goc, 'Dấu hiệu nhận biết': 'Bạn Nguyễn Minh nói 25 > 3' },
  ];
  const kq = kiemTraTinhHuong(ds, dm);
  const loiDong = (d: number) => kq.loi.filter((l) => l.dong === d).map((l) => l.thongBao).join(' | ');
  assert.match(loiDong(2), /bắt buộc/);
  assert.match(loiDong(3), /CHỮ IN HOA/);
  assert.match(loiDong(4), /Không có kĩ năng T5.KHONG-CO/);
  assert.match(loiDong(5), /tối đa 150/);
  assert.match(loiDong(6), /trùng với đáp án đúng/);
  assert.equal(loiDong(7), '');
  assert.ok(kq.canhBao.some((c) => c.dong === 7 && /tên/.test(c.thongBao)));
  assert.equal(kq.hopLe.length, 1);
});
test('Sổ lỗi sai thực tế: đọc ngày, mã chưa có thì vào hàng chờ, bắt ngày tương lai và số học sinh sai', () => {
  const ds = batNap(lay('Mau-nap-tinh-huong-sai.xlsx|Lỗi sai thực tế'));
  const kq = kiemTraLoiThucTe(ds, dm, homNay);
  assert.deepEqual(kq.loi, []);
  assert.equal(kq.hopLe.length, 2);
  assert.equal(kq.hopLe[0].ngay, '2026-12-09');
  assert.equal(kq.hopLe[0].maDoan, 'STP-CHIA-QUEN-DOI-PHAY');
  assert.equal(kq.hopLe[1].maDoan, null);
  const xau = kiemTraLoiThucTe([{ ...ds[0], 'Ngày *': '31/12/2026' }, { ...ds[0], 'Số học sinh mắc *': '0' }, { ...ds[0], 'Ngày *': '31/02/2026' }], dm, homNay);
  assert.equal(xau.hopLe.length, 0); assert.equal(xau.loi.length, 3);
  assert.equal(docNgay('46000'), '2025-12-09'); // ô ngày Excel kiểu số
});
test('Mẫu câu hỏi: 2 dòng ví dụ hợp lệ khi bật nạp — câu có dạng máy và câu trắc nghiệm tự soạn', () => {
  const kq = kiemTraCauHoi(batNap(lay('Mau-nap-cau-hoi.xlsx|Câu hỏi')), dm);
  assert.deepEqual(kq.loi, []);
  const [a, b] = kq.hopLe;
  assert.equal(a.may?.dang, 'stp_so_sanh');
  assert.deepEqual(a.dapAnSai.map((x) => [x.dapAn, x.ma, x.nguon]), [['<', 'SO-SANH-STP-THEO-DO-DAI', 'may']]);
  assert.equal(a.openEdu.type, 'MCQ');
  assert.equal(b.may, null);
  assert.equal(b.openEdu.type, 'MCQ');
  assert.deepEqual(b.openEdu.key.misconceptions, { B: 'PHAN-TRAM-CONG-THANG', C: 'PHAN-TRAM-CONG-THANG' });
});
test('File 72 câu sàng lọc nạp được nguyên vẹn: 72 câu, không lỗi, đáp án khớp máy', () => {
  const kq = kiemTraCauHoi(lay('72-cau-sang-loc-lop5.xlsx|Câu hỏi'), dm);
  assert.deepEqual(kq.loi, []);
  assert.equal(kq.hopLe.length, 72);
  assert.equal(kq.hopLe.reduce((s, c) => s + c.dapAnSai.length, 0), 146);
});
test('Mẫu câu hỏi: bắt đáp án gõ nhầm, tham số thiếu, kiểu câu không hợp, "đáp án sai" thật ra đúng, mã trùng', () => {
  const goc = batNap(lay('Mau-nap-cau-hoi.xlsx|Câu hỏi'))[0];
  const ds = [
    { ...goc, 'Mã câu *': 'X-1', 'Đáp án đúng *': '<' },
    { ...goc, 'Mã câu *': 'X-2', 'Tham số máy': 'x=4,7' },
    { ...goc, 'Mã câu *': 'X-3', 'Kiểu câu *': 'Điền đáp án' },
    { ...goc, 'Mã câu *': 'X-4', 'Dạng bài máy': 'stp_cong_tru', 'Tham số máy': 'x=3,5; y=1,25; phep=+', 'Kiểu câu *': 'Điền đáp án', 'Đáp án đúng *': '4,75', 'Đáp án sai 1': '4,750', 'Mã sai 1': 'STP-KHONG-THANG-DAU-PHAY' },
    { ...goc, 'Mã câu *': 'X-5' },
    { ...goc, 'Mã câu *': 'X-5' },
    { ...goc, 'Mã câu *': 'X-6', 'Dạng bài máy': 'stp_cong_tru', 'Tham số máy': 'x=3,5; y=1,25; phep=+', 'Kiểu câu *': 'Điền đáp án', 'Đáp án đúng *': '' },
  ];
  const kq = kiemTraCauHoi(ds, dm);
  const loiDong = (d: number) => kq.loi.filter((l) => l.dong === d).map((l) => l.thongBao).join(' | ');
  assert.match(loiDong(2), /máy tính ra ">"/);
  assert.match(loiDong(3), /Thiếu "y"/);
  assert.match(loiDong(4), /cần kiểu câu "Điền dấu"/);
  assert.match(loiDong(5), /trùng đáp án đúng/);
  assert.equal(loiDong(6), '');
  assert.match(loiDong(7), /bị trùng/);
  assert.equal(loiDong(8), ''); // để trống đáp án đúng: app tự điền từ máy
  assert.equal(kq.hopLe.find((c) => c.ma === 'X-6')!.dapAnDung, '4,75');
});
