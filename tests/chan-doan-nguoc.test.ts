// Kiểm thử chẩn đoán ngược trên dữ liệu thật: 72 câu sàng lọc, tiên quyết lớp 5 của OPEN-EDU, 27 mã sai lầm.
// "Học sinh ảo" trả lời bằng đáp án đúng (kĩ năng em biết) hoặc đáp án sai dự đoán đầu tiên (kĩ năng em hổng),
// rồi được chấm bằng chính chanDoan của bộ quy tắc sai — đi đúng luồng app sẽ chạy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAU_SANG_LOC } from '../data/cau-sang-loc.ts';
import { giaiDung, duDoanSai, chanDoan } from '../engine/quy-tac-sai.ts';
import { MA_SAI_LAM } from '../engine/ma-sai-lam.ts';
import {
  type DoThiKiNang, type TrangThaiChanDoan, type KetLuan,
  batDauChanDoan, cauTiepTheo, ghiTraLoi, tongKet, phienMoi, dungDoThi, kiNangDinh, CAI_DAT_MAC_DINH,
} from '../engine/chan-doan-nguoc.ts';

const docJson = (f: string) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const TIEN_QUYET: Record<string, string[]> = docJson('../data/openedu_prereqs_lop5.json').prereqs;
const MA_OE: Array<{ code: string; skill_code: string; root_skill: string | null }> = docJson('../data/openedu_misconceptions.json');

const DT: DoThiKiNang = dungDoThi({
  tienQuyet: TIEN_QUYET,
  cau: CAU_SANG_LOC,
  maSaiLam: MA_SAI_LAM.map((m) => {
    const oe = MA_OE.find((x) => x.code === m.ma);
    return { ma: m.ma, kiNang: oe?.skill_code ?? m.kiNang, kiNangGoc: oe?.root_skill };
  }),
});
const CAU = new Map(CAU_SANG_LOC.map((c) => [c.id, c]));

/** Chạy một phiên với học sinh ảo; trả trạng thái cuối và danh sách câu đã hỏi. */
function chayPhien(tt: TrangThaiChanDoan, biet: Set<string>, traLoiRieng: Record<string, string> = {}) {
  const daHoi: string[] = [];
  for (let c = cauTiepTheo(tt, DT); c; c = cauTiepTheo(tt, DT)) {
    const cau = CAU.get(c.cau)!;
    const traLoi = traLoiRieng[c.cau] ?? (biet.has(c.kiNang) ? giaiDung(cau.may).viet : duDoanSai(cau.may)[0]?.dapAn.viet ?? '0');
    const kq = chanDoan(cau.may, traLoi);
    tt = ghiTraLoi(tt, DT, { kiNang: c.kiNang, cau: c.cau, dung: kq.dung, ma: kq.ma });
    daHoi.push(c.cau);
  }
  return { tt, daHoi };
}
const KN_CO_CAU = Object.keys(DT.cau);

/* ---------- 0. Dữ liệu ---------- */
test('dữ liệu: 24 kĩ năng có câu đều có tiên quyết trên OPEN-EDU, đồ thị không có vòng', () => {
  assert.equal(KN_CO_CAU.length, 24);
  for (const k of KN_CO_CAU) assert.ok(k in TIEN_QUYET, `thiếu tiên quyết của ${k}`);
  for (const k of KN_CO_CAU) assert.deepEqual(DT.cau[k].map((id) => CAU.get(id)!.muc), [1, 2, 3], `${k} phải hỏi Mức 1 → 3`);
  const mau: Record<string, number> = {};
  const di = (k: string): void => {
    if (mau[k] === 2) return;
    assert.notEqual(mau[k], 1, `vòng tiên quyết qua ${k}`);
    mau[k] = 1;
    for (const t of TIEN_QUYET[k] ?? []) di(t);
    mau[k] = 2;
  };
  KN_CO_CAU.forEach(di);
  assert.equal(DT.kiNangCuaMa['CONG-TU-CONG-MAU'], 'T4.PS.QUY-DONG', 'mã OPEN-EDU chỉ tới kĩ năng gốc');
  assert.equal(DT.kiNangCuaMa['HON-SO-DOI-SAI'], 'T5.PS.THAP-PHAN-HON-SO', 'mã đề xuất chỉ tới kĩ năng của mã');
});

/* ---------- 1. Một kĩ năng: dừng sớm, câu thứ 3 khi chia đôi ---------- */
test('em biết kĩ năng mục tiêu: 2 câu đúng là đạt, không hỏi câu 3, không có lỗ hổng', () => {
  const { tt, daHoi } = chayPhien(batDauChanDoan(['T5.TSPT.TINH-TI-SO-PT'], DT), new Set(KN_CO_CAU));
  assert.deepEqual(daHoi, ['TS-PT-1', 'TS-PT-2']);
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.dat, ['T5.TSPT.TINH-TI-SO-PT']);
  assert.equal(tk.loHongGoc.length, 0);
  assert.equal(tk.xong, true);
});
test('một đúng một sai thì hỏi câu thứ 3 để phân định', () => {
  const sai1 = duDoanSai(CAU.get('TS-PT-1')!.may)[0].dapAn.viet;
  const { daHoi, tt } = chayPhien(batDauChanDoan(['T5.TSPT.TINH-TI-SO-PT'], DT), new Set(KN_CO_CAU), { 'TS-PT-1': sai1 });
  assert.deepEqual(daHoi, ['TS-PT-1', 'TS-PT-2', 'TS-PT-3']);
  assert.equal(tt.ketLuan['T5.TSPT.TINH-TI-SO-PT'], 'dat');
});

/* ---------- 2. Ví dụ trong kế hoạch: tính tỉ số phần trăm ---------- */
test('hổng chia số thập phân: lỗ hổng gốc là T5.STPPT.CHIA, không phải kĩ năng mục tiêu', () => {
  const biet = new Set(KN_CO_CAU.filter((k) => k !== 'T5.TSPT.TINH-TI-SO-PT' && k !== 'T5.STPPT.CHIA'));
  const { tt, daHoi } = chayPhien(batDauChanDoan(['T5.TSPT.TINH-TI-SO-PT'], DT), biet);
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.chuaDat.sort(), ['T5.STPPT.CHIA', 'T5.TSPT.TINH-TI-SO-PT']);
  assert.deepEqual(tk.loHongGoc.map((l) => l.kiNang), ['T5.STPPT.CHIA']);
  assert.deepEqual(tk.loHongGoc[0].tienQuyetChuaCoCau, ['T4.PT.CHIA-2-CS'], 'báo GV tiên quyết lớp 4 chưa có câu');
  assert.ok(tk.loHongGoc[0].maSaiLam.length > 0, 'ghi lại mã sai lầm em mắc');
  assert.equal(tt.ketLuan['T5.TSPT.NHAN-BIET'], 'dat');
  assert.equal(tt.ketLuan['T5.STPPT.NHAN'], 'dat');
  assert.ok(daHoi.length <= 15);
  assert.equal(tk.xong, true);
});
test('hổng từ hỗn số: dò xuống ba tầng, lỗ hổng gốc là T5.PS.THAP-PHAN-HON-SO', () => {
  const hong = ['T5.TSPT.TINH-TI-SO-PT', 'T5.TSPT.NHAN-BIET', 'T5.PS.THAP-PHAN-HON-SO'];
  const biet = new Set(KN_CO_CAU.filter((k) => !hong.includes(k)));
  const { tt } = chayPhien(batDauChanDoan(['T5.TSPT.TINH-TI-SO-PT'], DT), biet);
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.loHongGoc.map((l) => l.kiNang), ['T5.PS.THAP-PHAN-HON-SO']);
  assert.deepEqual(tk.loHongGoc[0].tienQuyetChuaCoCau.sort(), ['T4.PS.KHAI-NIEM', 'T4.PT.NHAN-CHIA-10']);
  assert.ok(tk.loHongGoc[0].maSaiLam.includes('HON-SO-DOI-SAI'));
});
test('kĩ năng chỉ có tiên quyết lớp 4: chính nó là lỗ hổng gốc, kèm tiên quyết để GV xem', () => {
  const { tt } = chayPhien(batDauChanDoan(['T5.PS.RUT-GON'], DT), new Set());
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.loHongGoc, [{ kiNang: 'T5.PS.RUT-GON', tienQuyetChuaCoCau: ['T4.PS.RUT-GON'], maSaiLam: ['RUT-GON-CHUA-TOI-GIAN'] }]);
});

/* ---------- 3. Nhảy thẳng theo mã sai lầm ---------- */
test('sai kiểu "so sánh theo độ dài" ở bài sắp xếp → hỏi ngay T5.STP.CAU-TAO, trước T5.STP.SO-SANH', () => {
  const hong = ['T5.STP.SAP-XEP', 'T5.STP.SO-SANH', 'T5.STP.CAU-TAO'];
  const biet = new Set(KN_CO_CAU.filter((k) => !hong.includes(k)));
  const { tt, daHoi } = chayPhien(batDauChanDoan(['T5.STP.SAP-XEP'], DT), biet);
  const kiNangTheoThuTu = [...new Set(daHoi.map((id) => CAU.get(id)!.kiNang))];
  assert.deepEqual(kiNangTheoThuTu.slice(0, 2), ['T5.STP.SAP-XEP', 'T5.STP.CAU-TAO'], 'kĩ năng thứ hai phải là kĩ năng gốc của mã');
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.loHongGoc.map((l) => l.kiNang), ['T5.STP.CAU-TAO']);
  assert.equal(tt.ketLuan['T5.STP.SO-SANH'], 'chua-dat', 'vẫn dò tiên quyết trực tiếp sau đó');
});
test('mã chỉ tới kĩ năng chưa có câu → ghi "nghi ngờ" cho GV, không hỏi', () => {
  // 1/4 + 3/8 = 4/12: cộng tử với tử, mẫu với mẫu → mã CONG-TU-CONG-MAU, kĩ năng gốc T4.PS.QUY-DONG (chưa có câu)
  const { tt } = chayPhien(batDauChanDoan(['T5.PS.BON-PHEP-TINH'], DT), new Set(KN_CO_CAU), { 'PS-4PT-1': '4/12' });
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.nghiNgo, [{ kiNang: 'T4.PS.QUY-DONG', maSaiLam: ['CONG-TU-CONG-MAU'] }]);
  assert.equal(tt.ketLuan['T5.PS.BON-PHEP-TINH'], 'dat', 'hai câu sau đúng nên vẫn đạt');
});

/* ---------- 4. Giới hạn 15 câu và phiên sau ---------- */
test('em hổng nhiều: dừng ở 15 câu, phiên sau hỏi tiếp phần còn lại, không câu nào hỏi lại', () => {
  const mucTieu = ['T5.TSPT.MAY-TINH', 'T5.STPPT.GIAI-TOAN', 'T5.PS.GIAI-TOAN'];
  let tt = batDauChanDoan(mucTieu, DT);
  const tatCa: string[] = [];
  let soPhien = 0;
  for (;;) {
    soPhien++;
    const r = chayPhien(tt, new Set());
    tt = r.tt;
    tatCa.push(...r.daHoi);
    assert.ok(r.daHoi.length <= CAI_DAT_MAC_DINH.toiDaCauMotPhien, `phiên ${soPhien} hỏi ${r.daHoi.length} câu`);
    const tk = tongKet(tt, DT);
    if (tk.xong) break;
    assert.equal(r.daHoi.length, 15, 'chưa xong thì phiên phải dùng hết 15 câu');
    assert.equal(tk.hetLuotPhienNay, true);
    assert.ok(tk.conPhaiHoi.length > 0);
    tt = phienMoi(tt);
    assert.ok(soPhien < 10, 'phải kết thúc');
  }
  assert.ok(soPhien >= 2, 'em hổng nhiều thì cần hơn một phiên');
  assert.equal(new Set(tatCa).size, tatCa.length, 'không hỏi lại câu nào');
  const tk = tongKet(tt, DT);
  // Hổng hết: lỗ hổng gốc là các kĩ năng "đáy" — mọi tiên quyết có câu của chúng đều không tồn tại.
  for (const l of tk.loHongGoc) assert.ok((TIEN_QUYET[l.kiNang] ?? []).every((t) => !(t in DT.cau)), `${l.kiNang} không phải đáy`);
  assert.ok(tk.loHongGoc.some((l) => l.kiNang === 'T5.PS.THAP-PHAN-HON-SO'));
});
test('trạng thái lưu dạng JSON rồi đọc lại vẫn chạy tiếp được', () => {
  let tt = batDauChanDoan(['T5.TSPT.MAY-TINH'], DT);
  tt = chayPhien(tt, new Set()).tt;
  const doc = JSON.parse(JSON.stringify(tt)) as TrangThaiChanDoan;
  assert.deepEqual(cauTiepTheo(phienMoi(doc), DT), cauTiepTheo(phienMoi(tt), DT));
});

/* ---------- 5. An toàn khi gọi sai ---------- */
test('gửi lại cùng câu không đếm hai lần; câu không phải câu đang hỏi bị từ chối', () => {
  const t0 = batDauChanDoan(['T5.STP.SO-SANH'], DT);
  const c = cauTiepTheo(t0, DT)!;
  const t1 = ghiTraLoi(t0, DT, { kiNang: c.kiNang, cau: c.cau, dung: true, ma: [] });
  assert.equal(ghiTraLoi(t1, DT, { kiNang: c.kiNang, cau: c.cau, dung: false, ma: [] }), t1);
  assert.equal(t1.cauPhienNay, 1);
  assert.throws(() => ghiTraLoi(t1, DT, { kiNang: 'T5.STP.SO-SANH', cau: 'STP-SS-3', dung: true, ma: [] }), /không phải câu đang hỏi/);
  assert.equal(t0.traLoi.length, 0, 'không sửa trạng thái cũ');
});
test('kĩ năng đã biết từ trước không bị hỏi lại; mục tiêu chưa có câu được báo riêng', () => {
  const daBiet: Record<string, KetLuan> = { 'T5.STPPT.NHAN': 'dat' };
  const { tt, daHoi } = chayPhien(batDauChanDoan(['T5.STPPT.CHIA', 'T5.DL.VAN-TOC'], DT, daBiet), new Set(['T5.STP.CAU-TAO']));
  assert.ok(!daHoi.some((id) => CAU.get(id)!.kiNang === 'T5.STPPT.NHAN'));
  const tk = tongKet(tt, DT);
  assert.deepEqual(tk.mucTieuChuaCoCau, ['T5.DL.VAN-TOC']);
  assert.deepEqual(tk.loHongGoc.map((l) => l.kiNang), ['T5.STPPT.CHIA']);
});

/* ---------- 6. Kĩ năng đỉnh của chủ đề (điểm bắt đầu của bài khởi động) ---------- */
test('kĩ năng đỉnh của 4 chủ đề lớp 5', () => {
  const chuDe = (tienTo: string) => KN_CO_CAU.filter((k) => k.startsWith(tienTo + '.'));
  assert.deepEqual(kiNangDinh(DT, chuDe('T5.PS')).sort(), ['T5.PS.CONG-KHAC-MAU', 'T5.PS.GIAI-TOAN', 'T5.PS.RUT-GON', 'T5.PS.THAP-PHAN-HON-SO']);
  assert.deepEqual(kiNangDinh(DT, chuDe('T5.STP')).sort(), ['T5.STP.LAM-TRON', 'T5.STP.SAP-XEP', 'T5.STP.SO-DO']);
  assert.deepEqual(kiNangDinh(DT, chuDe('T5.STPPT')).sort(), ['T5.STPPT.GIAI-TOAN', 'T5.STPPT.NHAM-10', 'T5.STPPT.TINH-CHAT']);
  assert.deepEqual(kiNangDinh(DT, chuDe('T5.TSPT')).sort(), ['T5.TSPT.MAY-TINH', 'T5.TSPT.TI-LE-BAN-DO', 'T5.TSPT.TONG-HIEU-TI']);
  assert.ok(!kiNangDinh(DT, KN_CO_CAU).includes('T5.STP.CAU-TAO'), 'cả 24: kĩ năng nền không là đỉnh');
});
