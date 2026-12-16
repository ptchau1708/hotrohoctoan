// Tính đáp án + đáp án sai dự đoán cho 72 câu sàng lọc, ghi ra data/cau-sang-loc.json
import { writeFileSync } from 'node:fs';
import { CAU_SANG_LOC } from '../data/cau-sang-loc.ts';
import { giaiDung, duDoanSai, xuatOpenEdu } from '../engine/quy-tac-sai.ts';
import { timMa } from '../engine/ma-sai-lam.ts';

const ra = CAU_SANG_LOC.map((c) => {
  const dung = giaiDung(c.may);
  const { dang, ...thamSo } = c.may as Record<string, unknown>;
  return {
    id: c.id, kiNang: c.kiNang, baiKNTT: c.baiKNTT, muc: c.muc, deBai: c.deBai, donVi: c.donVi ?? '', ghiChu: c.ghiChu ?? '',
    dang, thamSo,
    dapAnDung: dung.viet, cachVietDungKhac: dung.cachVietKhac,
    saiDuDoan: duDoanSai(c.may).map((d) => ({
      dapAn: d.dapAn.viet, ma: d.ma, maKhac: d.maKhac, ghiChu: d.ghiChu, trangThai: timMa(d.ma)!.trangThai,
    })),
    openEdu: xuatOpenEdu(c.may),
  };
});
writeFileSync(new URL('../data/cau-sang-loc.json', import.meta.url), JSON.stringify(ra, null, 2));
const kn = new Set(ra.map((r) => r.kiNang));
const tong = ra.reduce((s, r) => s + r.saiDuDoan.length, 0);
const coSan = ra.reduce((s, r) => s + r.saiDuDoan.filter((d) => d.trangThai === 'co-san').length, 0);
console.log(`${ra.length} câu, ${kn.size} kĩ năng, ${tong} đáp án sai dự đoán (${coSan} theo mã có sẵn), câu không có dự đoán: ${ra.filter((r) => !r.saiDuDoan.length).map((r) => r.id).join(', ') || 'không'}`);
for (const r of ra) console.log(r.id.padEnd(11), String(r.dapAnDung).padEnd(16), r.saiDuDoan.map((d) => `${d.dapAn}[${d.ma}${d.maKhac.length ? '+' + d.maKhac.join('+') : ''}]`).join('  '));
