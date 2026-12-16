// Xuất mọi thứ file Excel cần (tên cột, danh mục, 72 câu) ra data/mau-nap-meta.json cho bước dựng Excel.
import { writeFileSync } from 'node:fs';
import { COT_CAU_HOI, COT_LOI_THUC_TE, COT_TINH_HUONG, DO_DUNG_AO, GIA_TRI_NAP, KIEU_CAU } from '../engine/cot-mau-nap.ts';
import { DANG_BAI, vietThamSo } from '../engine/tham-so.ts';
import { MA_SAI_LAM } from '../engine/ma-sai-lam.ts';
import { CAU_SANG_LOC } from '../data/cau-sang-loc.ts';
import { duDoanSai, giaiDung } from '../engine/quy-tac-sai.ts';

const kieuCau = (dang: string) => (dang === 'ps_so_sanh' || dang === 'stp_so_sanh' ? 'Điền dấu' : dang === 'stp_sap_xep' ? 'Sắp xếp' : 'Điền đáp án');
const meta = {
  cot: { tinhHuong: COT_TINH_HUONG, loiThucTe: COT_LOI_THUC_TE, cauHoi: COT_CAU_HOI },
  doDung: DO_DUNG_AO, kieuCau: KIEU_CAU, giaTriNap: GIA_TRI_NAP,
  dangBai: Object.entries(DANG_BAI).map(([k, v]) => ({ ma: k, ten: v.ten, truong: v.truong.map(([t, ki]) => `${t} (${Array.isArray(ki) ? ki.join(' / ') : ki})`).join('; '), viDuDe: v.viDuDe, viDuThamSo: v.viDuThamSo })),
  maSaiLam: MA_SAI_LAM,
  cauSangLoc: CAU_SANG_LOC.map((c) => ({
    nap: 'Có', ma: c.id, kiNang: c.kiNang, bai: c.baiKNTT, muc: c.muc, deBai: c.deBai, donVi: c.donVi ?? '',
    kieu: kieuCau(c.may.dang), dapAnDung: giaiDung(c.may).viet, dang: c.may.dang, thamSo: vietThamSo(c.may), ghiChu: c.ghiChu ?? '',
    duDoan: duDoanSai(c.may).map((d) => ({ dapAn: d.dapAn.viet, ma: d.ma, maKhac: d.maKhac.join(', '), ghiChu: d.ghiChu, trangThai: MA_SAI_LAM.find((m) => m.ma === d.ma)!.trangThai })),
  })),
};
writeFileSync(new URL('../data/mau-nap-meta.json', import.meta.url), JSON.stringify(meta, null, 1));
console.log('ok', meta.cauSangLoc.length);
