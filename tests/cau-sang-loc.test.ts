import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAU_SANG_LOC } from '../data/cau-sang-loc.ts';
import { giaiDung, duDoanSai, chanDoan, xuatOpenEdu } from '../engine/quy-tac-sai.ts';

const KN24 = ['T5.PS.RUT-GON', 'T5.PS.QUY-DONG-SO-SANH', 'T5.PS.THAP-PHAN-HON-SO', 'T5.PS.BON-PHEP-TINH', 'T5.PS.CONG-KHAC-MAU', 'T5.PS.GIAI-TOAN',
  'T5.STP.DOC-VIET', 'T5.STP.CAU-TAO', 'T5.STP.SO-SANH', 'T5.STP.SAP-XEP', 'T5.STP.SO-DO', 'T5.STP.LAM-TRON',
  'T5.STPPT.CONG-TRU', 'T5.STPPT.NHAN', 'T5.STPPT.CHIA', 'T5.STPPT.NHAM-10', 'T5.STPPT.TINH-CHAT', 'T5.STPPT.GIAI-TOAN',
  'T5.TSPT.NHAN-BIET', 'T5.TSPT.TI-LE-BAN-DO', 'T5.TSPT.TONG-HIEU-TI', 'T5.TSPT.TINH-TI-SO-PT', 'T5.TSPT.GIA-TRI-PT', 'T5.TSPT.MAY-TINH'];

test('đủ 72 câu: 24 kĩ năng × 3 câu, đủ Mức 1-2-3, mã câu không trùng', () => {
  assert.equal(CAU_SANG_LOC.length, 72);
  assert.equal(new Set(CAU_SANG_LOC.map((c) => c.id)).size, 72);
  for (const kn of KN24) {
    const cs = CAU_SANG_LOC.filter((c) => c.kiNang === kn);
    assert.equal(cs.length, 3, kn);
    assert.deepEqual(cs.map((c) => c.muc).sort(), [1, 2, 3], kn);
  }
});
test('mỗi câu giải được, có ít nhất 1 đáp án sai dự đoán, chẩn đoán lại khớp', () => {
  for (const c of CAU_SANG_LOC) {
    const dung = giaiDung(c.may);
    assert.equal(chanDoan(c.may, dung.viet).dung, true, c.id);
    const sai = duDoanSai(c.may);
    assert.ok(sai.length >= 1, `${c.id} chưa có đáp án sai dự đoán`);
    for (const d of sai) assert.ok(chanDoan(c.may, d.dapAn.viet).ma.includes(d.ma), `${c.id} ${d.dapAn.viet}`);
    xuatOpenEdu(c.may); // không lỗi
  }
});
