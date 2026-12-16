// BỘ QUY TẮC SAI — phần cốt lõi của app "Hỗ trợ học toán".
// Cho một câu hỏi (dạng bài + tham số), bộ máy:
//   1) giaiDung(cau)          → đáp án đúng
//   2) duDoanSai(cau)         → các đáp án sai học sinh hay viết, kèm mã sai lầm và lời giải thích
//   3) chanDoan(cau, traLoi)  → câu trả lời của học sinh đúng hay sai, sai theo mã nào
//   4) xuatOpenEdu(cau)       → câu hỏi dạng OPEN-EDU (key.accepted / key.misconceptions)
// Không dùng AI, không dùng số thực: mọi phép tính là phân số BigInt chính xác.

import {
  type PS, ps, cong, tru, nhan, chia, soSanh, bang, ucln, bcnn, mu10, luyThua10,
  docSo, soChuSoThapPhan, boDauPhay, vietThapPhan, vietPhanSo, vietSo, lamTron, catBo, thuaSoNhoNhat,
} from './so-hoc.ts';
import { MA_CO_SAN } from './ma-sai-lam.ts';

/* ============================== DẠNG BÀI ============================== */

export type Dau = '<' | '>' | '=';
export type CauHoi =
  | { dang: 'ps_cong_tru'; a: number; b: number; c: number; d: number; phep: '+' | '-' }
  | { dang: 'ps_so_sanh'; a: number; b: number; c: number; d: number }
  | { dang: 'ps_bang_nhau'; a: number; b: number; m: number } // a/b = ?/m — hỏi tử số
  | { dang: 'ps_rut_gon'; a: number; b: number }
  | { dang: 'ps_chia'; a: number; b: number; c: number; d: number }
  | { dang: 'hon_so_ra_ps'; w: number; a: number; b: number } // w a/b
  | { dang: 'stp_so_sanh'; x: string; y: string }
  | { dang: 'stp_sap_xep'; cacSo: string[] } // xếp từ bé đến lớn
  | { dang: 'stp_cong_tru'; x: string; y: string; phep: '+' | '-' }
  | { dang: 'stp_nhan'; x: string; y: string }
  | { dang: 'stp_nhan_chia_10'; x: string; k: number; phep: 'x' | ':' } // với 10^k
  | { dang: 'stp_chia'; x: string; y: string }
  | { dang: 'stp_lam_tron'; x: string; chuSo: number } // giữ bao nhiêu chữ số thập phân (0 = số tự nhiên)
  | { dang: 'gia_tri_chu_so'; x: string; chuSo: string } // giá trị của chữ số (xuất hiện đúng 1 lần)
  | { dang: 'viet_stp_tu_hang'; hang: Record<string, number> } // {"0":3,"-2":7} = 3 đơn vị, 7 phần trăm
  | { dang: 'doi_don_vi'; giaTri: string; tu: string; sang: string }
  | { dang: 'so_do_ra_stp'; lon: number; donViLon: string; nho: number; donViNho: string }
  | { dang: 'pt_cua_mot_so'; n: string; p: string; kieu: 'cua' | 'tang' | 'giam' }
  | { dang: 'ti_so_pt'; a: string; b: string } // a là bao nhiêu phần trăm của b
  | { dang: 'pt_hai_lan'; n: string; p: string; thuTu: 'giam-tang' | 'tang-giam' } // giảm p% rồi tăng p% (hoặc ngược lại)
  | { dang: 'tong_hieu'; tong: number; hieu: number; hoi: 'lon' | 'be' }
  | { dang: 'tong_ti'; tong: number; m: number; n: number; hoi: 'lon' | 'be' } // số bé : số lớn = m : n
  | { dang: 'hieu_ti'; hieu: number; m: number; n: number; hoi: 'lon' | 'be' }
  | { dang: 'ti_so'; a: number; b: number } // tỉ số của a và b
  | { dang: 'ti_le_ban_do'; tiLe: number; doDaiCm: string; sang: 'm' | 'km' }
  // Biểu thức nhiều bước (tính thuận tiện): đề như viết, và cách nhóm thuận tiện (có ngoặc)
  | { dang: 'bieu_thuc'; bieuThuc: string; thuanTien: string };

export type TenDang = CauHoi['dang'];
export const CAC_DANG: TenDang[] = [
  'ps_cong_tru', 'ps_so_sanh', 'ps_bang_nhau', 'ps_rut_gon', 'ps_chia', 'hon_so_ra_ps',
  'stp_so_sanh', 'stp_sap_xep', 'stp_cong_tru', 'stp_nhan', 'stp_nhan_chia_10', 'stp_chia', 'stp_lam_tron',
  'gia_tri_chu_so', 'viet_stp_tu_hang', 'doi_don_vi', 'so_do_ra_stp',
  'pt_cua_mot_so', 'pt_hai_lan', 'ti_so_pt', 'tong_hieu', 'tong_ti', 'hieu_ti', 'ti_so', 'ti_le_ban_do', 'bieu_thuc',
];

/** Đáp án: một số, một dấu so sánh, hoặc một dãy số đã xếp. */
export type DapAn =
  | { loai: 'so'; giaTri: PS; viet: string; cachVietKhac: string[]; tu?: bigint; mau?: bigint }
  | { loai: 'dau'; dau: Dau; viet: string; cachVietKhac: string[] }
  | { loai: 'day'; day: string[]; viet: string; cachVietKhac: string[] };

export interface DuDoan {
  dapAn: DapAn;
  ma: string;
  ghiChu: string; // học sinh đã làm gì để ra đáp án này
}

const LOI = (s: string): never => { throw new Error(s); };

/* ---------- tạo đáp án ---------- */
/** Số viết dạng thập phân (không hữu hạn thì viết phân số). */
const soTP = (v: PS, hauTo = ''): DapAn => ({ loai: 'so', giaTri: v, viet: vietSo(v) + hauTo, cachVietKhac: [] });
/** Phân số như học sinh viết (chưa rút gọn), kèm dạng rút gọn. */
const soPS = (tu: bigint, mau: bigint): DapAn => {
  const v = ps(tu, mau);
  const tho = mau === 1n ? `${tu}` : `${tu}/${mau}`;
  const khac = new Set<string>([vietPhanSo(v)]);
  const tp = vietThapPhan(v);
  if (tp && v.d !== 1n) khac.add(tp);
  khac.delete(tho);
  return { loai: 'so', giaTri: v, viet: tho, cachVietKhac: [...khac], tu, mau };
};
const dauSS = (c: -1 | 0 | 1): DapAn => {
  const dau: Dau = c < 0 ? '<' : c > 0 ? '>' : '=';
  return { loai: 'dau', dau, viet: dau, cachVietKhac: [] };
};
const dayStp = (day: string[]): DapAn => ({ loai: 'day', day, viet: day.join('; '), cachVietKhac: [] });

/** Viết số với đúng k chữ số thập phân (dùng cho làm tròn: 3,50). */
function vietCoDinh(v: PS, k: number): string {
  const n = (v.n * mu10(k)) / v.d;
  if (k === 0) return n.toString();
  const s = n.toString().padStart(k + 1, '0');
  return `${s.slice(0, s.length - k)},${s.slice(s.length - k)}`;
}

/* ---------- đơn vị đo ---------- */
interface BangDonVi { ten: string; donVi: string[]; muMoiBac: number }
const BANG_DON_VI: BangDonVi[] = [
  { ten: 'độ dài', donVi: ['km', 'hm', 'dam', 'm', 'dm', 'cm', 'mm'], muMoiBac: 1 },
  { ten: 'khối lượng', donVi: ['tấn', 'tạ', 'yến', 'kg', 'hg', 'dag', 'g'], muMoiBac: 1 },
  { ten: 'diện tích', donVi: ['km²', 'hm²', 'dam²', 'm²', 'dm²', 'cm²', 'mm²'], muMoiBac: 2 },
  { ten: 'thể tích', donVi: ['m³', 'dm³', 'cm³'], muMoiBac: 3 },
];
const chuanDonVi = (u: string) => {
  const t = u.trim().normalize('NFC').replace(/2$/, '²').replace(/3$/, '³').replace(/^ha$/i, 'hm²');
  return t === 'tan' ? 'tấn' : t === 'ta' ? 'tạ' : t === 'yen' ? 'yến' : t;
};
/** Số bậc (dương: đổi sang đơn vị bé hơn) và số mũ của 10 cho mỗi bậc. */
function bacDonVi(tu: string, sang: string): { bac: number; mu: number } {
  const a = chuanDonVi(tu);
  const b = chuanDonVi(sang);
  for (const bang of BANG_DON_VI) {
    const i = bang.donVi.indexOf(a);
    const j = bang.donVi.indexOf(b);
    if (i >= 0 && j >= 0) return { bac: j - i, mu: bang.muMoiBac };
  }
  return LOI(`Không đổi được từ "${tu}" sang "${sang}"`);
}

/* ---------- hàng của chữ số ---------- */
/** Số mũ của hàng (đơn vị = 0, phần mười = -1, chục = 1) của chữ số xuất hiện duy nhất trong x. */
function muCuaChuSo(x: string, chuSo: string): number {
  const s = x.trim().replace('.', ',');
  const so = [...s].filter((ch) => ch === chuSo).length;
  if (so !== 1) LOI(`Chữ số ${chuSo} phải xuất hiện đúng một lần trong ${x}`);
  const [nguyen, le = ''] = s.split(',');
  const i = nguyen.indexOf(chuSo);
  if (i >= 0) return nguyen.length - 1 - i;
  return -(le.indexOf(chuSo) + 1);
}

/* ============================== GIẢI ĐÚNG ============================== */

export function giaiDung(c: CauHoi): DapAn {
  switch (c.dang) {
    case 'ps_cong_tru': {
      const v = (c.phep === '+' ? cong : tru)(ps(c.a, c.b), ps(c.c, c.d));
      if (v.n < 0n) LOI('Hiệu âm — tiểu học chưa học');
      return soPS(v.n, v.d);
    }
    case 'ps_so_sanh':
      return dauSS(soSanh(ps(c.a, c.b), ps(c.c, c.d)));
    case 'ps_bang_nhau': {
      const tu = (BigInt(c.a) * BigInt(c.m));
      if (tu % BigInt(c.b) !== 0n) LOI('Tử số cần tìm không là số tự nhiên');
      return soTP(ps(tu / BigInt(c.b)));
    }
    case 'ps_rut_gon': {
      const v = ps(c.a, c.b);
      return soPS(v.n, v.d);
    }
    case 'ps_chia': {
      const v = chia(ps(c.a, c.b), ps(c.c, c.d));
      return soPS(v.n, v.d);
    }
    case 'hon_so_ra_ps':
      return soPS(BigInt(c.w * c.b + c.a), BigInt(c.b));
    case 'stp_so_sanh':
      return dauSS(soSanh(docSo(c.x), docSo(c.y)));
    case 'stp_sap_xep':
      return dayStp([...c.cacSo].sort((p, q) => soSanh(docSo(p), docSo(q))));
    case 'stp_cong_tru': {
      const v = (c.phep === '+' ? cong : tru)(docSo(c.x), docSo(c.y));
      if (v.n < 0n) LOI('Hiệu âm');
      return soTP(v);
    }
    case 'stp_nhan':
      return soTP(nhan(docSo(c.x), docSo(c.y)));
    case 'stp_nhan_chia_10':
      return soTP(c.phep === 'x' ? nhan(docSo(c.x), luyThua10(c.k)) : chia(docSo(c.x), luyThua10(c.k)));
    case 'stp_chia':
      return soTP(chia(docSo(c.x), docSo(c.y)));
    case 'stp_lam_tron': {
      const v = lamTron(docSo(c.x), c.chuSo);
      return { ...soTP(v), viet: vietCoDinh(v, c.chuSo) };
    }
    case 'gia_tri_chu_so':
      return soTP(nhan(ps(BigInt(c.chuSo)), luyThua10(muCuaChuSo(c.x, c.chuSo))));
    case 'viet_stp_tu_hang': {
      let v = ps(0);
      for (const [e, d] of Object.entries(c.hang)) v = cong(v, nhan(ps(d), luyThua10(Number(e))));
      return soTP(v);
    }
    case 'doi_don_vi': {
      const { bac, mu } = bacDonVi(c.tu, c.sang);
      return soTP(nhan(docSo(c.giaTri), luyThua10(bac * mu)));
    }
    case 'so_do_ra_stp': {
      const { bac, mu } = bacDonVi(c.donViLon, c.donViNho);
      if (bac <= 0) LOI('Đơn vị nhỏ phải bé hơn đơn vị lớn');
      return soTP(cong(ps(c.lon), ps(c.nho, mu10(bac * mu))));
    }
    case 'pt_cua_mot_so': {
      const n = docSo(c.n);
      const p = docSo(c.p);
      const tram = ps(100);
      const he = c.kieu === 'cua' ? p : c.kieu === 'tang' ? cong(tram, p) : tru(tram, p);
      return soTP(chia(nhan(n, he), tram));
    }
    case 'ti_so_pt':
      return soTP(nhan(chia(docSo(c.a), docSo(c.b)), ps(100)), '%');
    case 'pt_hai_lan': {
      const tram = ps(100), p = docSo(c.p);
      if (soSanh(p, tram) >= 0) LOI('Phần trăm phải nhỏ hơn 100');
      const giam = chia(tru(tram, p), tram), tang = chia(cong(tram, p), tram);
      return soTP(nhan(nhan(docSo(c.n), giam), tang));
    }
    case 'tong_hieu': {
      const lon = ps(c.tong + c.hieu, 2);
      const be = ps(c.tong - c.hieu, 2);
      return soTP(c.hoi === 'lon' ? lon : be);
    }
    case 'tong_ti': {
      const phan = ps(c.tong, c.m + c.n);
      return soTP(nhan(phan, ps(c.hoi === 'be' ? c.m : c.n)));
    }
    case 'hieu_ti': {
      if (c.n <= c.m) LOI('Hiệu – tỉ cần m < n');
      const phan = ps(c.hieu, c.n - c.m);
      return soTP(nhan(phan, ps(c.hoi === 'be' ? c.m : c.n)));
    }
    case 'ti_so':
      return soPS(BigInt(c.a), BigInt(c.b));
    case 'ti_le_ban_do': {
      const cm = nhan(docSo(c.doDaiCm), ps(c.tiLe));
      return soTP(chia(cm, ps(c.sang === 'm' ? 100 : 100000)));
    }
    case 'bieu_thuc': {
      const v = tinhCay(docBieuThuc(c.bieuThuc));
      if (!bang(v, tinhCay(docBieuThuc(c.thuanTien)))) LOI('Cách nhóm thuận tiện không bằng biểu thức đề bài');
      if (v.n < 0n) LOI('Kết quả âm');
      return soTP(v);
    }
  }
}

/* ============================== BIỂU THỨC NHIỀU BƯỚC ============================== */
// Đọc biểu thức số thập phân với + − × : và ngoặc. Mỗi phép tính là một "bước", đánh số theo thứ tự
// học sinh tính (trong ngoặc trước, nhân chia trước cộng trừ, từ trái sang phải).

type Phep = '+' | '-' | '×' | ':';
type Nut = { k: 'so'; s: string } | { k: 'phep'; phep: Phep; l: Nut; r: Nut };

export function docBieuThuc(chuoi: string): Nut {
  const t = chuoi.replace(/\s+/g, '').replace(/[x*]/g, '×').replace(/[÷/]/g, ':').replace(/[−–]/g, '-');
  let i = 0;
  const so = (): Nut => {
    if (t[i] === '(') { i++; const n = tong(); if (t[i] !== ')') LOI(`Thiếu dấu ")" trong "${chuoi}"`); i++; return n; }
    const m = /^\d+(?:[,.]\d+)?/.exec(t.slice(i));
    if (!m) LOI(`Không đọc được biểu thức "${chuoi}" ở vị trí ${i + 1}`);
    i += m![0].length;
    return { k: 'so', s: m![0].replace('.', ',') };
  };
  const nhanChia = (): Nut => {
    let n = so();
    while (t[i] === '×' || t[i] === ':') { const phep = t[i++] as Phep; n = { k: 'phep', phep, l: n, r: so() }; }
    return n;
  };
  const tong = (): Nut => {
    let n = nhanChia();
    while (t[i] === '+' || t[i] === '-') { const phep = t[i++] as Phep; n = { k: 'phep', phep, l: n, r: nhanChia() }; }
    return n;
  };
  const goc = tong();
  if (i !== t.length) LOI(`Thừa kí tự trong biểu thức "${chuoi}"`);
  return goc;
}

const tinhPhep = (phep: Phep, a: PS, b: PS): PS =>
  phep === '+' ? cong(a, b) : phep === '-' ? tru(a, b) : phep === '×' ? nhan(a, b) : chia(a, b);

/** Tính cây; nếu có `thay`, bước số `thay.buoc` lấy giá trị sai `thay.v` thay cho kết quả đúng. */
function tinhCay(n: Nut, thay?: { buoc: number; v: PS }, dem = { i: 0 }): PS {
  if (n.k === 'so') return docSo(n.s);
  const a = tinhCay(n.l, thay, dem);
  const b = tinhCay(n.r, thay, dem);
  dem.i++;
  return thay && dem.i === thay.buoc ? thay.v : tinhPhep(n.phep, a, b);
}

/** Các bước của biểu thức theo thứ tự tính, kèm hai số học sinh đang có ở bước đó. */
function cacBuoc(n: Nut): Array<{ phep: Phep; a: PS; b: PS }> {
  const ra: Array<{ phep: Phep; a: PS; b: PS }> = [];
  const di = (x: Nut): PS => {
    if (x.k === 'so') return docSo(x.s);
    const a = di(x.l), b = di(x.r);
    ra.push({ phep: x.phep, a, b });
    return tinhPhep(x.phep, a, b);
  };
  di(n);
  return ra;
}


/** Sai "tách phần": tính riêng phần nguyên và phần thập phân như hai số tự nhiên, không nhớ (2,75 + 7,25 = 9,100). */
function tachPhan(phep: Phep, sa: string, sb: string): { v: PS; viet: string } | null {
  const tach = (s: string): [bigint, string] => { const [n, f = ''] = s.trim().replace('.', ',').split(','); return [BigInt(n), f]; };
  const [ia, fa] = tach(sa), [ib, fb] = tach(sb);
  let I: bigint, F: bigint, d: number;
  if (phep === '+' && fa.length > 0 && fa.length === fb.length) { I = ia + ib; F = BigInt(fa) + BigInt(fb); d = fa.length; }
  else if (phep === '×' && fa.length > 0 && fb.length === 0) { I = ia * ib; F = BigInt(fa) * ib; d = fa.length; }
  else if (phep === '×' && fb.length > 0 && fa.length === 0) { I = ib * ia; F = BigInt(fb) * ia; d = fb.length; }
  else return null;
  if (F < mu10(d)) return null; // không tràn sang phần nguyên thì cách làm này lại ra đúng
  const fs = F.toString().padStart(d, '0');
  return { v: docSo(`${I},${fs}`), viet: `${I},${fs}` };
}

const LA_LUY_THUA_10 = (v: PS) => v.d === 1n && /^10+$/.test(v.n.toString());

/** Các cách làm sai MỘT phép tính (cùng quy tắc với các dạng một bước). */
function saiMotPhep(phep: Phep, a: PS, b: PS): Array<{ v: PS; ma: string; viec: string }> {
  const sa = vietThapPhan(a), sb = vietThapPhan(b);
  if (sa === null || sb === null) return [];
  const da = soChuSoThapPhan(sa), db = soChuSoThapPhan(sb);
  const A = boDauPhay(sa), B = boDauPhay(sb);
  const ra: Array<{ v: PS; ma: string; viec: string }> = [];
  const tp = tachPhan(phep, sa, sb);
  if (tp) ra.push({ v: tp.v, ma: 'STP-TACH-PHAN-NGUYEN', viec: `${sa} ${phep} ${sb}: tính riêng phần nguyên và phần thập phân, ra ${tp.viet}` });
  if (phep === '+' || phep === '-') {
    const R = phep === '+' ? A + B : A - B;
    if (da !== db && R >= 0n) ra.push({ v: ps(R, mu10(Math.max(da, db))), ma: 'STP-KHONG-THANG-DAU-PHAY', viec: `đặt ${sa} ${phep === '+' ? '+' : '−'} ${sb} thẳng chữ số cuối` });
  } else if (phep === '×') {
    const muoi = LA_LUY_THUA_10(b) ? [a, sa, sb] as const : LA_LUY_THUA_10(a) ? [b, sb, sa] as const : null;
    if (muoi) {
      if (soChuSoThapPhan(muoi[1]) > 0) ra.push({ v: muoi[0], ma: 'NHAN-10-THEM-0-STP', viec: `${muoi[1]} × ${muoi[2]}: viết thêm chữ số 0 thay vì dời dấu phẩy` });
    } else {
      const P = A * B;
      ra.push({ v: ps(P, mu10(Math.max(da, db))), ma: 'STP-NHAN-SAI-DAU-PHAY', viec: `${sa} × ${sb}: chỉ tách chữ số thập phân của một thừa số` });
      ra.push({ v: ps(P, mu10(Math.min(da, db))), ma: 'STP-NHAN-SAI-DAU-PHAY', viec: `${sa} × ${sb}: chỉ tách chữ số thập phân của một thừa số` });
    }
  } else {
    if (db > 0) ra.push({ v: chia(a, ps(B)), ma: 'STP-CHIA-QUEN-DOI-PHAY', viec: `${sa} : ${sb}: bỏ dấu phẩy ở số chia, không dời ở số bị chia` });
    const q = chia(a, b);
    ra.push({ v: nhan(q, ps(10)), ma: 'STP-THUONG-SAI-DAU-PHAY', viec: `${sa} : ${sb}: đặt dấu phẩy ở thương lệch một hàng` });
    ra.push({ v: chia(q, ps(10)), ma: 'STP-THUONG-SAI-DAU-PHAY', viec: `${sa} : ${sb}: đặt dấu phẩy ở thương lệch một hàng` });
  }
  return ra;
}

/** Mọi đáp án sai khi học sinh sai đúng MỘT bước (bước 1 trước), theo cả cách tính lần lượt và cách nhóm thuận tiện. */
export function buocSaiBieuThuc(c: { bieuThuc: string; thuanTien: string }): Array<{ v: PS; ma: string; ghiChu: string; buoc: number }> {
  const ra: Array<{ v: PS; ma: string; ghiChu: string; buoc: number }> = [];
  const cach: Array<[string, string]> = [[c.bieuThuc, 'tính lần lượt'], [c.thuanTien, 'nhóm thuận tiện']];
  for (const [bt, ten] of cach) {
    const cay = docBieuThuc(bt);
    cacBuoc(cay).forEach((b, k) => {
      for (const s of saiMotPhep(b.phep, b.a, b.b)) {
        ra.push({ v: tinhCay(cay, { buoc: k + 1, v: s.v }), ma: s.ma, buoc: k + 1, ghiChu: `Bước ${k + 1} (${ten}): ${s.viec}` });
      }
    });
  }
  return ra.sort((x, y) => x.buoc - y.buoc);
}

/* ============================== QUY TẮC SAI ============================== */

type QuyTac = { ma: string; dang: TenDang[]; sinh: (c: any) => Array<[DapAn | null, string]> };

const duongHoacNull = (v: PS) => (v.n > 0n ? v : null);
const soNeuDep = (v: PS | null, hauTo = '') => (v && v.n >= 0n && vietThapPhan(v) !== null ? soTP(v, hauTo) : null);

export const QUY_TAC: QuyTac[] = [
  /* ---------------- PHÂN SỐ ---------------- */
  {
    ma: 'CONG-TU-CONG-MAU', dang: ['ps_cong_tru'],
    sinh: (c) => {
      if (c.phep === '+') return [[soPS(BigInt(c.a + c.c), BigInt(c.b + c.d)), 'Cộng tử với tử, mẫu với mẫu']];
      if (c.b > c.d && c.a >= c.c) return [[soPS(BigInt(c.a - c.c), BigInt(c.b - c.d)), 'Trừ tử cho tử, mẫu cho mẫu']];
      return [];
    },
  },
  {
    ma: 'KHONG-QUY-DONG', dang: ['ps_cong_tru', 'ps_so_sanh'],
    sinh: (c) => {
      if (c.b === c.d) return [];
      if (c.dang === 'ps_so_sanh') return [[dauSS(Math.sign(c.a - c.c) as -1 | 0 | 1), 'Chỉ so sánh tử số, không quy đồng']];
      const tu = c.phep === '+' ? c.a + c.c : c.a - c.c;
      if (tu < 0) return [];
      return [
        [soPS(BigInt(tu), BigInt(Math.max(c.b, c.d))), 'Giữ mẫu số lớn hơn, cộng/trừ luôn tử số'],
        [soPS(BigInt(tu), BigInt(Math.min(c.b, c.d))), 'Giữ mẫu số bé hơn, cộng/trừ luôn tử số'],
      ];
    },
  },
  {
    ma: 'QUY-DONG-CHI-NHAN-MAU', dang: ['ps_cong_tru', 'ps_bang_nhau'],
    sinh: (c) => {
      if (c.dang === 'ps_bang_nhau') return c.m !== c.b ? [[soTP(ps(c.a)), 'Nhân (chia) mẫu số nhưng giữ nguyên tử số']] : [];
      if (c.b === c.d) return [];
      const tu = c.phep === '+' ? c.a + c.c : c.a - c.c;
      if (tu < 0) return [];
      const L = bcnn(BigInt(c.b), BigInt(c.d));
      const P = BigInt(c.b * c.d);
      const ra: Array<[DapAn | null, string]> = [[soPS(BigInt(tu), L), 'Quy đồng mẫu số nhưng giữ nguyên tử số']];
      if (P !== L) ra.push([soPS(BigInt(tu), P), 'Lấy tích hai mẫu làm mẫu chung, giữ nguyên tử số']);
      return ra;
    },
  },
  {
    ma: 'CONG-CUNG-SO-TU-MAU', dang: ['ps_bang_nhau'],
    sinh: (c) => {
      const tu = c.a + (c.m - c.b);
      return tu >= 0 && c.m !== c.b ? [[soTP(ps(tu)), c.m > c.b ? `Cộng ${c.m - c.b} vào cả tử và mẫu` : `Trừ ${c.b - c.m} ở cả tử và mẫu`]] : [];
    },
  },
  {
    ma: 'PS-MAU-LON-HON-LON-HON', dang: ['ps_so_sanh'],
    sinh: (c) => (c.b === c.d ? [] : [[dauSS(Math.sign(c.b - c.d) as -1 | 0 | 1), 'Nghĩ mẫu số lớn hơn thì phân số lớn hơn']]),
  },
  {
    ma: 'RUT-GON-CHUA-TOI-GIAN', dang: ['ps_rut_gon'],
    sinh: (c) => {
      const g = ucln(BigInt(c.a), BigInt(c.b));
      const p = thuaSoNhoNhat(g);
      if (g < 2n || p === g) return [];
      const a = BigInt(c.a), b = BigInt(c.b);
      const ra: Array<[DapAn | null, string]> = [[soPS(a / p, b / p), `Mới chia cả tử và mẫu cho ${p}`]];
      const q = g / p; // ước lớn nhất còn chưa tối giản
      if (q !== p) ra.push([soPS(a / q, b / q), `Mới chia cả tử và mẫu cho ${q}`]);
      return ra;
    },
  },
  {
    ma: 'CHIA-PS-KHONG-DAO', dang: ['ps_chia'],
    sinh: (c) => [
      [soPS(BigInt(c.a * c.c), BigInt(c.b * c.d)), 'Nhân thẳng với phân số thứ hai, không đảo ngược'],
      [soPS(BigInt(c.b * c.c), BigInt(c.a * c.d)), 'Đảo ngược nhầm phân số thứ nhất'],
    ],
  },
  {
    ma: 'HON-SO-DOI-SAI', dang: ['hon_so_ra_ps'],
    sinh: (c) => [
      [soPS(BigInt(c.w + c.a), BigInt(c.b)), 'Cộng phần nguyên vào tử số'],
      [soPS(BigInt(c.w * c.a + c.b), BigInt(c.b)), 'Nhân phần nguyên với tử số rồi cộng mẫu số'],
    ],
  },

  /* ---------------- SỐ THẬP PHÂN ---------------- */
  {
    ma: 'SO-SANH-STP-THEO-DO-DAI', dang: ['stp_so_sanh', 'stp_sap_xep'],
    sinh: (c) => {
      // khóa sai: phần nguyên, rồi phần thập phân đọc như số tự nhiên (0,25 → 25)
      const khoa = (s: string): [bigint, bigint] => {
        const [ng, le = '0'] = s.trim().replace('.', ',').split(',');
        return [BigInt(ng), BigInt(le)];
      };
      const ss = (p: string, q: string): -1 | 0 | 1 => {
        const [a1, b1] = khoa(p), [a2, b2] = khoa(q);
        if (a1 !== a2) return a1 < a2 ? -1 : 1;
        return b1 < b2 ? -1 : b1 > b2 ? 1 : 0;
      };
      if (c.dang === 'stp_so_sanh') return [[dauSS(ss(c.x, c.y)), 'So sánh phần thập phân như số tự nhiên (số nào nhiều chữ số hơn thì lớn hơn)']];
      return [[dayStp([...c.cacSo].sort(ss)), 'Xếp theo phần thập phân đọc như số tự nhiên']];
    },
  },
  {
    ma: 'STP-KHONG-THANG-DAU-PHAY', dang: ['stp_cong_tru'],
    sinh: (c) => {
      const k = Math.max(soChuSoThapPhan(c.x), soChuSoThapPhan(c.y));
      const X = boDauPhay(c.x), Y = boDauPhay(c.y);
      const R = c.phep === '+' ? X + Y : X - Y;
      if (R < 0n) return [];
      return [[soTP(ps(R, mu10(k))), 'Đặt thẳng chữ số cuối (không thẳng dấu phẩy) rồi tính']];
    },
  },
  {
    ma: 'STP-TACH-PHAN-NGUYEN', dang: ['stp_cong_tru', 'stp_nhan'],
    sinh: (c) => {
      const tp = tachPhan(c.dang === 'stp_nhan' ? '×' : c.phep, c.x, c.y);
      return tp ? [[{ ...soTP(tp.v), viet: tp.viet }, 'Tính riêng phần nguyên và phần thập phân như hai số tự nhiên, không nhớ']] : [];
    },
  },
  {
    ma: 'STP-NHAN-SAI-DAU-PHAY', dang: ['stp_nhan'],
    sinh: (c) => {
      const dx = soChuSoThapPhan(c.x), dy = soChuSoThapPhan(c.y);
      const P = boDauPhay(c.x) * boDauPhay(c.y);
      return [
        [soTP(ps(P, mu10(Math.max(dx, dy)))), 'Chỉ tách số chữ số thập phân của một thừa số (nhiều hơn)'],
        [soTP(ps(P, mu10(Math.min(dx, dy)))), 'Chỉ tách số chữ số thập phân của một thừa số (ít hơn)'],
      ];
    },
  },
  {
    ma: 'NHAN-10-THEM-0-STP', dang: ['stp_nhan_chia_10'],
    sinh: (c) => {
      if (c.phep !== 'x' || soChuSoThapPhan(c.x) === 0) return [];
      const viet = c.x.trim().replace('.', ',') + '0'.repeat(c.k);
      return [[{ ...soTP(docSo(viet)), viet }, `Viết thêm ${c.k} chữ số 0 vào cuối thay vì dời dấu phẩy`]];
    },
  },
  {
    ma: 'STP-CHIA-QUEN-DOI-PHAY', dang: ['stp_chia'],
    sinh: (c) => {
      if (soChuSoThapPhan(c.y) === 0) return [];
      return [[soNeuDep(chia(docSo(c.x), ps(boDauPhay(c.y)))), 'Bỏ dấu phẩy ở số chia nhưng không dời dấu phẩy ở số bị chia']];
    },
  },
  {
    ma: 'STP-THUONG-SAI-DAU-PHAY', dang: ['stp_chia', 'stp_nhan_chia_10'],
    sinh: (c) => {
      if (c.dang === 'stp_nhan_chia_10') {
        if (c.phep !== ':') return [];
        const x = docSo(c.x);
        const ra: Array<[DapAn | null, string]> = [[soTP(nhan(x, luyThua10(c.k))), 'Dời dấu phẩy sang phải (sai chiều)']];
        ra.push([soTP(chia(x, luyThua10(c.k + 1))), 'Dời dấu phẩy sang trái thừa một chữ số']);
        if (c.k >= 2) ra.push([soTP(chia(x, luyThua10(c.k - 1))), 'Dời dấu phẩy sang trái thiếu một chữ số']);
        return ra;
      }
      const q = chia(docSo(c.x), docSo(c.y));
      return [
        [soNeuDep(nhan(q, ps(10))), 'Thương đúng chữ số nhưng dấu phẩy lệch (gấp 10 lần)'],
        [soNeuDep(chia(q, ps(10))), 'Thương đúng chữ số nhưng dấu phẩy lệch (kém 10 lần)'],
      ];
    },
  },
  {
    ma: 'LAM-TRON-CAT-BO', dang: ['stp_lam_tron'],
    sinh: (c) => {
      const v = catBo(docSo(c.x), c.chuSo);
      return [[{ ...soTP(v), viet: vietCoDinh(v, c.chuSo) }, 'Bỏ bớt chữ số phía sau, không xét chữ số liền sau']];
    },
  },
  {
    ma: 'STP-LAM-TRON-SAI-HANG', dang: ['stp_lam_tron'],
    sinh: (c) => {
      const x = docSo(c.x);
      const ra: Array<[DapAn | null, string]> = [];
      if (soChuSoThapPhan(c.x) > c.chuSo + 1) {
        const v = lamTron(x, c.chuSo + 1);
        ra.push([{ ...soTP(v), viet: vietCoDinh(v, c.chuSo + 1) }, 'Làm tròn tới hàng thấp hơn hàng đề yêu cầu']);
      }
      if (c.chuSo >= 1) {
        const v = lamTron(x, c.chuSo - 1);
        ra.push([{ ...soTP(v), viet: vietCoDinh(v, c.chuSo - 1) }, 'Làm tròn tới hàng cao hơn hàng đề yêu cầu']);
      }
      return ra;
    },
  },
  {
    ma: 'GIA-TRI-CHU-SO-NHAM-HANG', dang: ['gia_tri_chu_so', 'viet_stp_tu_hang'],
    sinh: (c) => {
      if (c.dang === 'gia_tri_chu_so') {
        const e = muCuaChuSo(c.x, c.chuSo);
        const d = ps(BigInt(c.chuSo));
        return [
          [soTP(d), 'Lấy chính chữ số làm giá trị'],
          [soTP(nhan(d, luyThua10(e + 1))), 'Đếm nhầm sang hàng cao hơn một bậc'],
          [soTP(nhan(d, luyThua10(e - 1))), 'Đếm nhầm sang hàng thấp hơn một bậc'],
        ];
      }
      // viết liền các chữ số phần thập phân, bỏ qua hàng trống (3 đơn vị 7 phần trăm → 3,7)
      let nguyen = 0n;
      const le: Array<[number, number]> = [];
      for (const [e, d] of Object.entries(c.hang as Record<string, number>)) {
        const k = Number(e);
        if (k >= 0) nguyen += BigInt(d) * mu10(k);
        else le.push([k, d]);
      }
      if (!le.length) return [];
      le.sort((p, q) => q[0] - p[0]);
      const chuoi = le.map(([, d]) => d).join('');
      return [[soTP(docSo(`${nguyen},${chuoi}`)), 'Viết liền các chữ số, bỏ quên hàng trống (không viết chữ số 0)']];
    },
  },
  {
    ma: 'DOI-DON-VI-SAI-HE-SO', dang: ['doi_don_vi', 'so_do_ra_stp'],
    sinh: (c) => {
      if (c.dang === 'so_do_ra_stp') {
        const s = String(c.nho);
        return [[soTP(cong(ps(c.lon), ps(c.nho, mu10(s.length)))), `Viết liền "${c.lon},${s}" mà không xét ${c.donViNho} là phần mấy của ${c.donViLon}`]];
      }
      const { bac, mu } = bacDonVi(c.tu, c.sang);
      const v = docSo(c.giaTri);
      const ra: Array<[DapAn | null, string]> = [];
      if (bac === 0) return ra;
      const dau = Math.sign(bac);
      if (mu > 1) ra.push([soTP(nhan(v, luyThua10(bac))), 'Dùng hệ số 10 cho mỗi bậc (như đơn vị độ dài)']);
      if (Math.abs(bac) >= 2) ra.push([soTP(nhan(v, luyThua10((bac - dau) * mu))), 'Đếm thiếu một bậc trong bảng đơn vị']);
      ra.push([soTP(nhan(v, luyThua10((bac + dau) * mu))), 'Đếm thừa một bậc trong bảng đơn vị']);
      return ra;
    },
  },

  /* ---------------- TỈ SỐ, PHẦN TRĂM ---------------- */
  {
    ma: 'PHAN-TRAM-CONG-THANG', dang: ['pt_cua_mot_so'],
    sinh: (c) => {
      const n = docSo(c.n), p = docSo(c.p);
      const ra: Array<[DapAn | null, string]> = [];
      if (c.kieu !== 'giam') ra.push([soTP(cong(n, p)), `Cộng thẳng ${c.p} vào ${c.n}`]);
      if (c.kieu !== 'tang') ra.push([soNeuDep(duongHoacNull(tru(n, p))), `Trừ thẳng ${c.p} khỏi ${c.n}`]);
      return ra;
    },
  },
  {
    ma: 'PHAN-TRAM-QUEN-NHAN-100', dang: ['ti_so_pt'],
    sinh: (c) => [[soNeuDep(chia(docSo(c.a), docSo(c.b))), 'Tìm thương nhưng quên nhân với 100']],
  },
  {
    ma: 'PT-KHAC-CO-SO', dang: ['ti_so_pt', 'pt_hai_lan'],
    sinh: (c) => {
      if (c.dang === 'ti_so_pt') return [[soNeuDep(nhan(chia(docSo(c.b), docSo(c.a)), ps(100)), '%'), 'Lấy ngược thương (nhầm số được coi là 100%)']];
      return [[soTP(docSo(c.n)), c.thuTu === 'giam-tang' ? 'Nghĩ giảm rồi tăng cùng một số phần trăm thì về số cũ' : 'Nghĩ tăng rồi giảm cùng một số phần trăm thì về số cũ']];
    },
  },
  {
    ma: 'PT-CHI-TIM-PHAN-TANG-GIAM', dang: ['pt_cua_mot_so', 'pt_hai_lan'],
    sinh: (c) => {
      if (c.dang === 'pt_cua_mot_so') {
        if (c.kieu === 'cua') return [];
        return [[soNeuDep(chia(nhan(docSo(c.n), docSo(c.p)), ps(100))), 'Chỉ tìm phần tăng/giảm, quên tính số sau khi tăng/giảm']];
      }
      // lần 1 làm đúng, lần 2 chỉ tìm phần tăng/giảm
      const lan1 = chia(nhan(docSo(c.n), c.thuTu === 'giam-tang' ? tru(ps(100), docSo(c.p)) : cong(ps(100), docSo(c.p))), ps(100));
      return [[soNeuDep(chia(nhan(lan1, docSo(c.p)), ps(100))), 'Lần thứ hai chỉ tìm phần tăng/giảm, quên tính ra số mới']];
    },
  },
  {
    ma: 'TONG-HIEU-NHAM-SO', dang: ['tong_hieu'],
    sinh: (c) => {
      const khac = c.hoi === 'lon' ? ps(c.tong - c.hieu, 2) : ps(c.tong + c.hieu, 2);
      return [
        [soNeuDep(khac), 'Gán nhầm kết quả cho số kia'],
        [soNeuDep(ps(c.tong + c.hieu)), 'Lấy tổng cộng hiệu nhưng quên chia 2'],
        [soNeuDep(duongHoacNull(ps(c.tong - c.hieu))), 'Lấy tổng trừ hiệu nhưng quên chia 2'],
      ];
    },
  },
  {
    ma: 'TI-SO-DAO-THU-TU', dang: ['ti_so', 'tong_ti', 'hieu_ti'],
    sinh: (c) => {
      if (c.dang === 'ti_so') return [[soPS(BigInt(c.b), BigInt(c.a)), 'Viết tỉ số ngược thứ tự']];
      const tongPhan = c.dang === 'tong_ti' ? c.m + c.n : c.n - c.m;
      const T = c.dang === 'tong_ti' ? c.tong : c.hieu;
      return [[soNeuDep(nhan(ps(T, tongPhan), ps(c.hoi === 'be' ? c.n : c.m))), 'Gán nhầm kết quả cho số kia']];
    },
  },
  {
    ma: 'TONG-TI-QUEN-TONG-PHAN', dang: ['tong_ti', 'hieu_ti'],
    sinh: (c) => {
      const phanHoi = c.hoi === 'be' ? c.m : c.n;
      const phanKia = c.hoi === 'be' ? c.n : c.m;
      if (c.dang === 'tong_ti') {
        const ra: Array<[DapAn | null, string]> = [[soNeuDep(nhan(ps(c.tong, phanKia), ps(phanHoi))), 'Chia tổng cho số phần của số kia, không cộng số phần']];
        if (c.n !== c.m) ra.push([soNeuDep(nhan(ps(c.tong, Math.abs(c.n - c.m)), ps(phanHoi))), 'Dùng hiệu số phần thay cho tổng số phần']);
        return ra;
      }
      return [[soNeuDep(nhan(ps(c.hieu, c.m + c.n), ps(phanHoi))), 'Dùng tổng số phần thay cho hiệu số phần']];
    },
  },
  {
    ma: 'TI-LE-BD-QUEN-DOI-DV', dang: ['ti_le_ban_do'],
    sinh: (c) => {
      const cm = nhan(docSo(c.doDaiCm), ps(c.tiLe));
      const chiaDung = c.sang === 'm' ? 100 : 100000;
      return [
        [soTP(cm), 'Nhân với tỉ lệ nhưng quên đổi từ xăng-ti-mét'],
        [soNeuDep(chia(cm, ps(chiaDung / 10))), 'Đổi đơn vị thiếu một bậc'],
        [soNeuDep(chia(cm, ps(chiaDung * 10))), 'Đổi đơn vị thừa một bậc'],
      ];
    },
  },
];

// Dạng biểu thức nhiều bước dùng lại các mã của phép tính một bước, áp ở từng bước
for (const qt of QUY_TAC) {
  const ma = qt.ma;
  if (!['STP-KHONG-THANG-DAU-PHAY', 'STP-NHAN-SAI-DAU-PHAY', 'NHAN-10-THEM-0-STP', 'STP-CHIA-QUEN-DOI-PHAY', 'STP-THUONG-SAI-DAU-PHAY', 'STP-TACH-PHAN-NGUYEN'].includes(ma)) continue;
  const cu = qt.sinh;
  qt.dang = [...qt.dang, 'bieu_thuc'];
  qt.sinh = (c) => (c.dang === 'bieu_thuc'
    ? buocSaiBieuThuc(c).filter((x) => x.ma === ma && x.v.n >= 0n).map((x) => [soTP(x.v), x.ghiChu] as [DapAn, string])
    : cu(c));
}

/* ============================== DỰ ĐOÁN ============================== */

/** Hai đáp án có trùng nhau không (rút gọn phân số thì so cả cách viết). */
function trung(dang: TenDang, x: DapAn, y: DapAn): boolean {
  if (x.loai !== y.loai) return false;
  if (x.loai === 'dau' && y.loai === 'dau') return x.dau === y.dau;
  if (x.loai === 'day' && y.loai === 'day') return x.day.join('|') === y.day.join('|');
  if (x.loai === 'so' && y.loai === 'so') {
    if (!bang(x.giaTri, y.giaTri)) return false;
    if (dang === 'ps_rut_gon') return x.viet === y.viet;
    return true;
  }
  return false;
}

/**
 * Các đáp án sai dự đoán cho một câu hỏi.
 * - Bỏ đáp án trùng với đáp án đúng (quy tắc không "nhận oan" học sinh làm đúng).
 * - Hai quy tắc ra cùng một đáp án: giữ một dòng, ghi đủ các mã ở `maKhac`.
 */
export function duDoanSai(c: CauHoi): Array<DuDoan & { maKhac: string[] }> {
  const dung = giaiDung(c);
  const ra: Array<DuDoan & { maKhac: string[] }> = [];
  for (const qt of QUY_TAC) {
    if (!qt.dang.includes(c.dang)) continue;
    for (const [dapAn, ghiChu] of qt.sinh(c)) {
      if (!dapAn || trung(c.dang, dapAn, dung)) continue;
      const cu = ra.find((r) => trung(c.dang, r.dapAn, dapAn));
      if (cu) { if (cu.ma !== qt.ma && !cu.maKhac.includes(qt.ma)) cu.maKhac.push(qt.ma); continue; }
      ra.push({ dapAn, ma: qt.ma, ghiChu, maKhac: [] });
    }
  }
  if (c.dang === 'bieu_thuc') {
    const buoc = (g: string) => Number(/Bước (\d+)/.exec(g)?.[1] ?? 99);
    ra.sort((x, y) => buoc(x.ghiChu) - buoc(y.ghiChu));
  }
  return ra;
}

/* ============================== ĐỌC CÂU TRẢ LỜI ============================== */

/** Chép nguyên văn hàm normalizeAnswer của OPEN-EDU (_shared/mastery/observe.ts) để hai bên so khớp như nhau. */
export function chuanHoaOpenEdu(s: string): string {
  let t = (s ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const lead = /^([-+]?[\d.,\s]*\d)(?:\s*[^\d\s.,/].*)?$/.exec(t);
  if (lead) {
    const raw = lead[1].replace(/\s/g, '');
    const dots = (raw.match(/\./g) ?? []).length;
    const commas = (raw.match(/,/g) ?? []).length;
    let num = raw;
    if (commas === 1 && dots === 0) num = raw.replace(',', '.');
    else if (dots > 1 || (dots === 1 && commas === 0 && /\.\d{3}$/.test(raw) && raw.length > 4)) num = raw.replace(/\./g, '');
    const n = Number(num);
    if (Number.isFinite(n)) return String(n);
  }
  t = t.replace(/\s*\/\s*/g, '/');
  return t;
}

const DANG_SO_SANH: TenDang[] = ['ps_so_sanh', 'stp_so_sanh'];

/** Đọc câu trả lời học sinh gõ thành đáp án; null nếu không đọc được. */
export function docTraLoi(c: CauHoi, traLoi: string): DapAn | null {
  const t = (traLoi ?? '').normalize('NFC').trim();
  if (!t) return null;
  if (DANG_SO_SANH.includes(c.dang)) {
    const m = /[<>=]/.exec(t);
    if (m) return dauSS(m[0] === '<' ? -1 : m[0] === '>' ? 1 : 0);
    const w = t.toLowerCase();
    if (/bé hơn|nhỏ hơn/.test(w)) return dauSS(-1);
    if (/lớn hơn/.test(w)) return dauSS(1);
    if (/bằng/.test(w)) return dauSS(0);
    return null;
  }
  if (c.dang === 'stp_sap_xep') {
    const phan = t.split(/\s*(?:;|<|\|)\s*/).filter(Boolean);
    try { phan.forEach((p) => docSo(p)); } catch { return null; }
    // giữ cách viết của đề để so khớp
    const theoDe = phan.map((p) => c.cacSo.find((s) => bang(docSo(s), docSo(p))) ?? p);
    return dayStp(theoDe);
  }
  // tỉ số "3:4" hoặc "3 : 4"
  const tiSo = /^(\d+)\s*:\s*(\d+)$/.exec(t);
  if (tiSo && Number(tiSo[2]) !== 0) return soPS(BigInt(tiSo[1]), BigInt(tiSo[2]));
  const s = chuanHoaOpenEdu(t);
  let m: RegExpExecArray | null;
  if ((m = /^(\d+)(?:\.(\d+))?$/.exec(s))) return soTP(docSo(s));
  if ((m = /^(\d+)\/(\d+)$/.exec(s)) && m[2] !== '0') return soPS(BigInt(m[1]), BigInt(m[2]));
  if ((m = /^(\d+) (\d+)\/(\d+)$/.exec(s)) && m[3] !== '0') {
    const [w, a, b] = [BigInt(m[1]), BigInt(m[2]), BigInt(m[3])];
    return soPS(w * b + a, b);
  }
  return null;
}

/* ============================== CHẨN ĐOÁN ============================== */

export interface KetQuaChanDoan {
  dung: boolean;
  docDuoc: boolean;
  ma: string[]; // mã sai lầm khớp (rỗng nếu đúng hoặc sai chưa có trong ngân hàng)
  ghiChu: string[];
  dapAnDung: string;
}

export function chanDoan(c: CauHoi, traLoi: string): KetQuaChanDoan {
  const dung = giaiDung(c);
  const hs = docTraLoi(c, traLoi);
  const kq: KetQuaChanDoan = { dung: false, docDuoc: !!hs, ma: [], ghiChu: [], dapAnDung: dung.viet };
  if (!hs) return kq;

  if (c.dang === 'ps_rut_gon' && hs.loai === 'so' && dung.loai === 'so' && bang(hs.giaTri, dung.giaTri)) {
    const toiGian = hs.mau === undefined || ucln(hs.tu!, hs.mau) === 1n;
    if (toiGian) return { ...kq, dung: true };
    return { ...kq, ma: ['RUT-GON-CHUA-TOI-GIAN'], ghiChu: ['Phân số vẫn còn rút gọn được'] };
  }
  const soVoiDung = c.dang === 'ps_rut_gon' ? trung('ps_cong_tru', hs, dung) : trung(c.dang, hs, dung);
  if (soVoiDung) return { ...kq, dung: true };

  for (const d of duDoanSai(c)) {
    const khop = c.dang === 'ps_rut_gon' ? trung('ps_cong_tru', d.dapAn, hs) : trung(c.dang, d.dapAn, hs);
    if (khop) {
      for (const ma of [d.ma, ...d.maKhac]) if (!kq.ma.includes(ma)) kq.ma.push(ma);
      kq.ghiChu.push(d.ghiChu);
    }
  }
  return kq;
}

/* ============================== XUẤT SANG OPEN-EDU ============================== */

export interface TuyChonXuat {
  kieu?: 'SHORT_ANSWER' | 'MCQ'; // dạng số: điền đáp án (mặc định) hoặc trắc nghiệm
  choPhepMaDeXuat?: boolean; // mặc định false: chỉ gửi 17 mã đã có trên OPEN-EDU
  soPhuongAnNhieu?: number; // số phương án trắc nghiệm (mặc định 4)
  hatGiong?: number; // trộn phương án ổn định
}
export interface CauOpenEdu {
  type: 'SHORT_ANSWER' | 'MCQ' | 'ORDERING';
  payload: Record<string, unknown>;
  key: Record<string, unknown> & { misconceptions: Record<string, string> };
}

function tron<T>(mang: T[], hat: number): T[] {
  const a = [...mang];
  let s = hat >>> 0 || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function xuatOpenEdu(c: CauHoi, tuyChon: TuyChonXuat = {}): CauOpenEdu {
  const dung = giaiDung(c);
  const duDoan = duDoanSai(c)
    .map((d) => ({ ...d, maGui: [d.ma, ...d.maKhac].find((m) => tuyChon.choPhepMaDeXuat || MA_CO_SAN.has(m)) }));
  const misconceptions: Record<string, string> = {};

  if (DANG_SO_SANH.includes(c.dang)) {
    const options = [{ id: 'lt', text: '<' }, { id: 'gt', text: '>' }, { id: 'eq', text: '=' }];
    const idCua = (d: Dau) => (d === '<' ? 'lt' : d === '>' ? 'gt' : 'eq');
    for (const d of duDoan) if (d.maGui && d.dapAn.loai === 'dau') misconceptions[idCua(d.dapAn.dau)] ??= d.maGui;
    return { type: 'MCQ', payload: { options }, key: { correct: idCua((dung as { dau: Dau }).dau), misconceptions } };
  }
  if (c.dang === 'stp_sap_xep') {
    const ids = c.cacSo.map((_, i) => String.fromCharCode(97 + i));
    const options = c.cacSo.map((s, i) => ({ id: ids[i], text: s }));
    const thanhId = (day: string[]) => day.map((s) => ids[c.cacSo.indexOf(s)]);
    for (const d of duDoan) if (d.maGui && d.dapAn.loai === 'day') misconceptions[thanhId(d.dapAn.day).join(',')] ??= d.maGui;
    return { type: 'ORDERING', payload: { options }, key: { order: thanhId((dung as { day: string[] }).day), misconceptions } };
  }

  const cachViet = (d: DapAn) => [d.viet, ...d.cachVietKhac];
  if ((tuyChon.kieu ?? 'SHORT_ANSWER') === 'SHORT_ANSWER') {
    // rút gọn phân số: chỉ nhận dạng tối giản; các dạng khác nhận cả cách viết tương đương
    const accepted = c.dang === 'ps_rut_gon' ? [dung.viet] : cachViet(dung);
    const daDung = new Set(accepted.map(chuanHoaOpenEdu));
    for (const d of duDoan) {
      if (!d.maGui) continue;
      for (const v of cachViet(d.dapAn)) {
        const k = chuanHoaOpenEdu(v);
        if (!daDung.has(k) && !(k in misconceptions)) misconceptions[k] = d.maGui;
      }
    }
    return { type: 'SHORT_ANSWER', payload: {}, key: { accepted, misconceptions } };
  }
  // Trắc nghiệm: đáp án đúng + các đáp án sai dự đoán (ưu tiên mỗi mã một phương án)
  const n = tuyChon.soPhuongAnNhieu ?? 4;
  const chon: typeof duDoan = [];
  const maDaCo = new Set<string>();
  for (const d of duDoan) if (d.maGui && !maDaCo.has(d.maGui) && chon.length < n - 1) { chon.push(d); maDaCo.add(d.maGui); }
  for (const d of duDoan) if (d.maGui && !chon.includes(d) && chon.length < n - 1) chon.push(d);
  const phuongAn = tron([{ text: dung.viet, ma: '' }, ...chon.map((d) => ({ text: d.dapAn.viet, ma: d.maGui! }))], tuyChon.hatGiong ?? 7);
  const options = phuongAn.map((p, i) => ({ id: 'ABCDEF'[i], text: p.text, ...(p.ma ? { misconception: p.ma } : {}) }));
  for (const o of options) if ('misconception' in o) misconceptions[o.id] = o.misconception as string;
  return { type: 'MCQ', payload: { options }, key: { correct: options.find((o) => o.text === dung.viet)!.id, misconceptions } };
}
