// Đọc / viết "tham số máy" dạng chữ cho giáo viên gõ trong Excel, vd: "a=1; b=2; c=1; d=3; phep=+".
// Danh sách số (sắp xếp) cách nhau bằng "|": "cacSo=0,5 | 0,45 | 0,6".
// Các hàng (viết số thập phân): "hang=0:3 | -2:7" nghĩa là 3 đơn vị, 7 phần trăm.
import type { CauHoi, TenDang } from './quy-tac-sai.ts';
import { giaiDung } from './quy-tac-sai.ts';

type KieuTruong = 'nguyen' | 'stp' | 'chuoi' | 'chuSo' | 'danhSach' | 'hang' | readonly string[];
interface MoTaDang { ten: string; truong: Array<[string, KieuTruong]>; viDuDe: string; viDuThamSo: string }

export const DANG_BAI: Record<TenDang, MoTaDang> = {
  ps_cong_tru: { ten: 'Cộng, trừ hai phân số', truong: [['a', 'nguyen'], ['b', 'nguyen'], ['c', 'nguyen'], ['d', 'nguyen'], ['phep', ['+', '-']]], viDuDe: '1/2 + 1/3', viDuThamSo: 'a=1; b=2; c=1; d=3; phep=+' },
  ps_so_sanh: { ten: 'So sánh hai phân số', truong: [['a', 'nguyen'], ['b', 'nguyen'], ['c', 'nguyen'], ['d', 'nguyen']], viDuDe: '3/4 … 3/8', viDuThamSo: 'a=3; b=4; c=3; d=8' },
  ps_bang_nhau: { ten: 'Tìm tử số của phân số bằng nhau', truong: [['a', 'nguyen'], ['b', 'nguyen'], ['m', 'nguyen']], viDuDe: '2/3 = …/12', viDuThamSo: 'a=2; b=3; m=12' },
  ps_rut_gon: { ten: 'Rút gọn phân số', truong: [['a', 'nguyen'], ['b', 'nguyen']], viDuDe: 'Rút gọn 24/36', viDuThamSo: 'a=24; b=36' },
  ps_chia: { ten: 'Chia hai phân số', truong: [['a', 'nguyen'], ['b', 'nguyen'], ['c', 'nguyen'], ['d', 'nguyen']], viDuDe: '2/3 : 4/5', viDuThamSo: 'a=2; b=3; c=4; d=5' },
  hon_so_ra_ps: { ten: 'Hỗn số ra phân số', truong: [['w', 'nguyen'], ['a', 'nguyen'], ['b', 'nguyen']], viDuDe: '2 1/3 = …', viDuThamSo: 'w=2; a=1; b=3' },
  stp_so_sanh: { ten: 'So sánh hai số thập phân', truong: [['x', 'stp'], ['y', 'stp']], viDuDe: '0,25 … 0,3', viDuThamSo: 'x=0,25; y=0,3' },
  stp_sap_xep: { ten: 'Xếp số thập phân từ bé đến lớn', truong: [['cacSo', 'danhSach']], viDuDe: '0,5; 0,45; 0,6', viDuThamSo: 'cacSo=0,5 | 0,45 | 0,6' },
  stp_cong_tru: { ten: 'Cộng, trừ số thập phân', truong: [['x', 'stp'], ['y', 'stp'], ['phep', ['+', '-']]], viDuDe: '3,5 + 1,25', viDuThamSo: 'x=3,5; y=1,25; phep=+' },
  stp_nhan: { ten: 'Nhân số thập phân', truong: [['x', 'stp'], ['y', 'stp']], viDuDe: '2,5 × 0,12', viDuThamSo: 'x=2,5; y=0,12' },
  stp_nhan_chia_10: { ten: 'Nhân, chia nhẩm với 10, 100, 1000', truong: [['x', 'stp'], ['k', 'nguyen'], ['phep', ['x', ':']]], viDuDe: '34,5 : 100', viDuThamSo: 'x=34,5; k=2; phep=:' },
  stp_chia: { ten: 'Chia cho số thập phân', truong: [['x', 'stp'], ['y', 'stp']], viDuDe: '4,5 : 0,5', viDuThamSo: 'x=4,5; y=0,5' },
  stp_lam_tron: { ten: 'Làm tròn số thập phân', truong: [['x', 'stp'], ['chuSo', 'nguyen']], viDuDe: 'Làm tròn 3,46 đến hàng phần mười', viDuThamSo: 'x=3,46; chuSo=1' },
  gia_tri_chu_so: { ten: 'Giá trị của một chữ số', truong: [['x', 'stp'], ['chuSo', 'chuSo']], viDuDe: 'Giá trị chữ số 7 trong 3,475', viDuThamSo: 'x=3,475; chuSo=7' },
  viet_stp_tu_hang: { ten: 'Viết số thập phân từ các hàng', truong: [['hang', 'hang']], viDuDe: '3 đơn vị, 7 phần trăm', viDuThamSo: 'hang=0:3 | -2:7' },
  doi_don_vi: { ten: 'Đổi đơn vị đo', truong: [['giaTri', 'stp'], ['tu', 'chuoi'], ['sang', 'chuoi']], viDuDe: '1 tạ = … kg', viDuThamSo: 'giaTri=1; tu=tạ; sang=kg' },
  so_do_ra_stp: { ten: 'Số đo hai đơn vị ra số thập phân', truong: [['lon', 'nguyen'], ['donViLon', 'chuoi'], ['nho', 'nguyen'], ['donViNho', 'chuoi']], viDuDe: '3 m 5 cm = … m', viDuThamSo: 'lon=3; donViLon=m; nho=5; donViNho=cm' },
  pt_cua_mot_so: { ten: 'Tìm phần trăm của một số (tăng, giảm)', truong: [['n', 'stp'], ['p', 'stp'], ['kieu', ['cua', 'tang', 'giam']]], viDuDe: '20% của 150', viDuThamSo: 'n=150; p=20; kieu=cua' },
  pt_hai_lan: { ten: 'Tăng (giảm) phần trăm hai lần liên tiếp', truong: [['n', 'stp'], ['p', 'stp'], ['thuTu', ['giam-tang', 'tang-giam']]], viDuDe: 'Giá 200 000 đồng, giảm 10% rồi tăng 10%', viDuThamSo: 'n=200000; p=10; thuTu=giam-tang' },
  ti_so_pt: { ten: 'Tỉ số phần trăm của hai số', truong: [['a', 'stp'], ['b', 'stp']], viDuDe: 'Tỉ số phần trăm của 15 và 60', viDuThamSo: 'a=15; b=60' },
  tong_hieu: { ten: 'Tìm hai số biết tổng và hiệu', truong: [['tong', 'nguyen'], ['hieu', 'nguyen'], ['hoi', ['lon', 'be']]], viDuDe: 'Tổng 50, hiệu 10, tìm số lớn', viDuThamSo: 'tong=50; hieu=10; hoi=lon' },
  tong_ti: { ten: 'Tìm hai số biết tổng và tỉ (bé : lớn = m : n)', truong: [['tong', 'nguyen'], ['m', 'nguyen'], ['n', 'nguyen'], ['hoi', ['lon', 'be']]], viDuDe: 'Tổng 60, tỉ số 2/3, tìm số bé', viDuThamSo: 'tong=60; m=2; n=3; hoi=be' },
  hieu_ti: { ten: 'Tìm hai số biết hiệu và tỉ (bé : lớn = m : n)', truong: [['hieu', 'nguyen'], ['m', 'nguyen'], ['n', 'nguyen'], ['hoi', ['lon', 'be']]], viDuDe: 'Hiệu 20, tỉ số 2/3, tìm số lớn', viDuThamSo: 'hieu=20; m=2; n=3; hoi=lon' },
  ti_so: { ten: 'Viết tỉ số của a và b', truong: [['a', 'nguyen'], ['b', 'nguyen']], viDuDe: 'Tỉ số của 3 và 4', viDuThamSo: 'a=3; b=4' },
  bieu_thuc: { ten: 'Biểu thức nhiều bước, tính thuận tiện (app đoán sai ở từng bước)', truong: [['bieuThuc', 'chuoi'], ['thuanTien', 'chuoi']], viDuDe: '2,75 + 4,6 + 7,25', viDuThamSo: 'bieuThuc=2,75 + 4,6 + 7,25; thuanTien=(2,75 + 7,25) + 4,6' },
  ti_le_ban_do: { ten: 'Tỉ lệ bản đồ (cm trên bản đồ → m hoặc km)', truong: [['tiLe', 'nguyen'], ['doDaiCm', 'stp'], ['sang', ['m', 'km']]], viDuDe: 'Tỉ lệ 1 : 500, 4 cm → … m', viDuThamSo: 'tiLe=500; doDaiCm=4; sang=m' },
};

export type KetQuaThamSo = { cau: CauHoi; loi: null } | { cau: null; loi: string };

/** Đọc chuỗi tham số thành câu hỏi máy; báo lỗi bằng tiếng Việt dễ hiểu. */
export function docThamSo(dang: string, chuoi: string): KetQuaThamSo {
  const md = DANG_BAI[dang as TenDang];
  if (!md) return { cau: null, loi: `Dạng bài "${dang}" không có trong danh sách` };
  const gt: Record<string, string> = {};
  for (const phan of (chuoi ?? '').split(';')) {
    if (!phan.trim()) continue;
    const i = phan.indexOf('=');
    if (i < 0) return { cau: null, loi: `"${phan.trim()}" thiếu dấu =` };
    gt[phan.slice(0, i).trim()] = phan.slice(i + 1).trim();
  }
  const cau: Record<string, unknown> = { dang };
  for (const [ten, kieu] of md.truong) {
    const v = gt[ten];
    if (v === undefined || v === '') return { cau: null, loi: `Thiếu "${ten}" (ví dụ: ${md.viDuThamSo})` };
    if (Array.isArray(kieu)) {
      if (!kieu.includes(v)) return { cau: null, loi: `"${ten}" chỉ nhận: ${kieu.join(', ')}` };
      cau[ten] = v;
    } else if (kieu === 'nguyen') {
      if (!/^-?\d+$/.test(v.replace(/\s/g, ''))) return { cau: null, loi: `"${ten}" phải là số tự nhiên` };
      cau[ten] = Number(v.replace(/\s/g, ''));
    } else if (kieu === 'stp') {
      if (!/^\d+([,.]\d+)?$/.test(v.replace(/\s/g, ''))) return { cau: null, loi: `"${ten}" phải là số (thập phân viết dấu phẩy)` };
      cau[ten] = v.replace(/\s/g, '').replace('.', ',');
    } else if (kieu === 'chuSo') {
      if (!/^\d$/.test(v)) return { cau: null, loi: `"${ten}" phải là một chữ số` };
      cau[ten] = v;
    } else if (kieu === 'danhSach') {
      const ds = v.split('|').map((s) => s.trim().replace('.', ',')).filter(Boolean);
      if (ds.length < 2 || ds.some((s) => !/^\d+(,\d+)?$/.test(s))) return { cau: null, loi: `"${ten}" phải là các số cách nhau bằng |` };
      cau[ten] = ds;
    } else if (kieu === 'hang') {
      const h: Record<string, number> = {};
      for (const p of v.split('|')) {
        const m = /^\s*(-?\d+)\s*:\s*(\d)\s*$/.exec(p);
        if (!m) return { cau: null, loi: `"${ten}" viết dạng hàng:chữ số, vd 0:3 | -2:7` };
        h[m[1]] = Number(m[2]);
      }
      cau[ten] = h;
    } else cau[ten] = v;
  }
  try {
    giaiDung(cau as CauHoi);
  } catch (e) {
    return { cau: null, loi: `Tham số không giải được: ${(e as Error).message}` };
  }
  return { cau: cau as CauHoi, loi: null };
}

/** Viết câu hỏi máy thành chuỗi tham số (ngược với docThamSo). */
export function vietThamSo(cau: CauHoi): string {
  const md = DANG_BAI[cau.dang];
  const r = cau as unknown as Record<string, unknown>;
  return md.truong.map(([ten, kieu]) => {
    const v = r[ten];
    if (kieu === 'danhSach') return `${ten}=${(v as string[]).join(' | ')}`;
    if (kieu === 'hang') return `${ten}=${Object.entries(v as Record<string, number>).map(([e, d]) => `${e}:${d}`).join(' | ')}`;
    return `${ten}=${v}`;
  }).join('; ');
}
