// Kiểm tra và chuyển các dòng giáo viên nạp từ file mẫu Excel thành bản ghi cho cơ sở dữ liệu.
// Trình duyệt đọc file .xlsx (vd bằng SheetJS: sheet_to_json(sheet, { defval: '' })) rồi đưa mảng dòng vào đây.
// Không dòng nào được ghi khi còn lỗi: app hiện bảng lỗi theo số dòng Excel để thầy/cô sửa rồi nạp lại.
import { type Cot, COT_CAU_HOI, COT_LOI_THUC_TE, COT_TINH_HUONG, DO_DUNG_AO, KIEU_CAU } from './cot-mau-nap.ts';
import { type CauHoi, chanDoan, chuanHoaOpenEdu, duDoanSai, xuatOpenEdu } from './quy-tac-sai.ts';
import { DANG_BAI, docThamSo } from './tham-so.ts';

export interface DanhMucNap {
  kiNang: Set<string>; // mã kĩ năng OPEN-EDU (lớp 3–5)
  maSaiLam: Map<string, 'co-san' | 'de-xuat' | 'cua-truong'>; // mã đã có trong ngân hàng
}
export interface ThongBaoDong { dong: number; cot: string; thongBao: string }
export interface KetQuaNap<T> { hopLe: T[]; loi: ThongBaoDong[]; canhBao: ThongBaoDong[]; boQua: number }

const MA_HOP_LE = /^[A-Z0-9][A-Z0-9-]{2,59}$/;
const HO_PHO_BIEN = 'Nguyễn|Trần|Lê|Phạm|Hoàng|Huỳnh|Phan|Vũ|Võ|Đặng|Bùi|Đỗ|Hồ|Ngô|Dương|Lý|Đinh|Trương|Lâm|Mai|Tô|Châu|Cao|Tạ|Lưu|Đoàn|Thái|La|Quách|Kiều';
const CO_THE_LA_TEN = new RegExp(`(?:^|[^\\p{L}])(?:${HO_PHO_BIEN})\\s+\\p{Lu}\\p{Ll}*`, 'u');
const SO_DIEN_THOAI = /(?:\+?84|0)\d{9,10}\b/;

/** Đổi dòng (khóa = tiêu đề cột Excel) thành dòng theo khóa nội bộ. Bỏ dấu * và khoảng trắng thừa ở tiêu đề. */
function theoKhoa(dong: Record<string, unknown>, cot: Cot[]): Record<string, string> {
  const chuan = (s: string) => s.replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const map = new Map(cot.map((c) => [chuan(c.tieuDe), c.khoa]));
  const ra: Record<string, string> = {};
  for (const [k, v] of Object.entries(dong)) {
    const khoa = map.get(chuan(k));
    if (khoa) ra[khoa] = v === null || v === undefined ? '' : String(v).normalize('NFC').trim();
  }
  return ra;
}
const tieuDe = (cot: Cot[], khoa: string) => cot.find((c) => c.khoa === khoa)!.tieuDe;
const laDongTrong = (d: Record<string, string>) => Object.entries(d).every(([k, v]) => k === 'nap' || !v);

function kiemTraChung(d: Record<string, string>, cot: Cot[], dong: number, loi: ThongBaoDong[], canhBao: ThongBaoDong[], boQuaBatBuoc: string[] = []) {
  for (const c of cot) {
    if (c.batBuoc && c.khoa !== 'nap' && !boQuaBatBuoc.includes(c.khoa) && !d[c.khoa]) loi.push({ dong, cot: c.tieuDe, thongBao: 'Ô bắt buộc đang trống' });
  }
  for (const c of cot) {
    const v = d[c.khoa];
    if (!v || c.khoa === 'nguoiSoan') continue;
    if (CO_THE_LA_TEN.test(v)) canhBao.push({ dong, cot: c.tieuDe, thongBao: 'Có thể đang ghi tên người. Không ghi tên học sinh trong ngân hàng.' });
    if (SO_DIEN_THOAI.test(v.replace(/[\s.]/g, ''))) canhBao.push({ dong, cot: c.tieuDe, thongBao: 'Có thể là số điện thoại — hãy xóa.' });
  }
}
/** Dòng nào được nạp: "Có" hoặc để trống mà có dữ liệu. "Ví dụ" / "Không" thì bỏ qua. */
const duocNap = (d: Record<string, string>) => {
  const n = (d.nap ?? '').toLowerCase();
  return n === 'có' || n === 'co' || (n === '' && !laDongTrong(d));
};
const tachDapAn = (s: string) => s.split(';').map((x) => x.trim()).filter(Boolean);

/* ======================= 1. TÌNH HUỐNG SAI & HƯỚNG DẪN HỖ TRỢ ======================= */

export interface TinhHuongNap {
  dong: number; ma: string; laMaMoi: boolean; ten: string; moTa: string;
  kiNang: string; kiNangGoc: string | null; bai: string | null; dang: string | null;
  viDu: string; dapAnDung: string; dapAnSai: string[]; dauHieu: string | null; cauPhanBiet: string | null;
  goiYHS: string; buoc: Array<{ thuTu: 1 | 2 | 3 | 4; noiDung: string; doDung: string | null }>;
  goiYGV: string | null; nguon: string | null; nguoiSoan: string | null; ghiChu: string | null;
}

export function kiemTraTinhHuong(dongs: Array<Record<string, unknown>>, dm: DanhMucNap, dongDau = 2): KetQuaNap<TinhHuongNap> {
  const kq: KetQuaNap<TinhHuongNap> = { hopLe: [], loi: [], canhBao: [], boQua: 0 };
  const daGap = new Set<string>();
  dongs.forEach((tho, i) => {
    const dong = dongDau + i;
    const d = theoKhoa(tho, COT_TINH_HUONG);
    if (!duocNap(d)) { kq.boQua++; return; }
    const loiTruoc = kq.loi.length;
    const T = (k: string) => tieuDe(COT_TINH_HUONG, k);
    kiemTraChung(d, COT_TINH_HUONG, dong, kq.loi, kq.canhBao);
    const ma = (d.ma ?? '').toUpperCase();
    if (ma && !MA_HOP_LE.test(ma)) kq.loi.push({ dong, cot: T('ma'), thongBao: 'Mã chỉ gồm CHỮ IN HOA không dấu, số và dấu gạch nối, dài 3–60 kí tự' });
    const laMaMoi = !!ma && !dm.maSaiLam.has(ma);
    if (laMaMoi) {
      if (!d.ten) kq.loi.push({ dong, cot: T('ten'), thongBao: `Mã mới ${ma}: cần tên ngắn` });
      if (!d.moTa) kq.loi.push({ dong, cot: T('moTa'), thongBao: `Mã mới ${ma}: cần mô tả sai lầm` });
      kq.canhBao.push({ dong, cot: T('ma'), thongBao: `Mã mới ${ma} sẽ vào danh sách chờ tổ chuyên môn duyệt; chưa gửi sang OPEN-EDU` });
    }
    if (d.kiNang && !dm.kiNang.has(d.kiNang)) kq.loi.push({ dong, cot: T('kiNang'), thongBao: `Không có kĩ năng ${d.kiNang} trên OPEN-EDU` });
    if (d.kiNangGoc && !dm.kiNang.has(d.kiNangGoc)) kq.loi.push({ dong, cot: T('kiNangGoc'), thongBao: `Không có kĩ năng ${d.kiNangGoc} trên OPEN-EDU` });
    if (d.dang && d.dang !== 'khac' && !(d.dang in DANG_BAI)) kq.loi.push({ dong, cot: T('dang'), thongBao: 'Dạng bài không có trong danh sách (chọn "khac" nếu không khớp)' });
    if (d.doDung && !DO_DUNG_AO.includes(d.doDung)) kq.canhBao.push({ dong, cot: T('doDung'), thongBao: 'Đồ dùng chưa có trong app — sẽ hiện như chữ, không mở được đồ dùng ảo' });
    if (d.goiYHS && [...d.goiYHS].length > 150) kq.loi.push({ dong, cot: T('goiYHS'), thongBao: `Gợi ý dài ${[...d.goiYHS].length} kí tự, tối đa 150` });
    if (d.bai && !/^Bài \d{1,2}$/.test(d.bai)) kq.canhBao.push({ dong, cot: T('bai'), thongBao: 'Nên viết dạng "Bài 22"' });
    const sai = tachDapAn(d.dapAnSai ?? '');
    if (d.dapAnDung) {
      const dung = chuanHoaOpenEdu(d.dapAnDung);
      for (const s of sai) if (chuanHoaOpenEdu(s) === dung) kq.loi.push({ dong, cot: T('dapAnSai'), thongBao: `"${s}" trùng với đáp án đúng` });
    }
    const khoaTrung = `${ma}|${(d.viDu ?? '').toLowerCase()}`;
    if (daGap.has(khoaTrung)) kq.canhBao.push({ dong, cot: T('viDu'), thongBao: 'Trùng mã và ví dụ với một dòng phía trên' });
    daGap.add(khoaTrung);
    if (kq.loi.length > loiTruoc) return;
    const rong = (s?: string) => (s ? s : null);
    kq.hopLe.push({
      dong, ma, laMaMoi, ten: d.ten ?? '', moTa: d.moTa ?? '', kiNang: d.kiNang, kiNangGoc: rong(d.kiNangGoc), bai: rong(d.bai),
      dang: rong(d.dang), viDu: d.viDu, dapAnDung: d.dapAnDung, dapAnSai: sai, dauHieu: rong(d.dauHieu), cauPhanBiet: rong(d.cauPhanBiet),
      goiYHS: d.goiYHS,
      buoc: [
        { thuTu: 1, noiDung: d.b1, doDung: null },
        { thuTu: 2, noiDung: d.b2, doDung: rong(d.doDung) },
        { thuTu: 3, noiDung: d.b3, doDung: null },
        { thuTu: 4, noiDung: d.b4, doDung: null },
      ],
      goiYGV: rong(d.goiYGV), nguon: rong(d.nguon), nguoiSoan: rong(d.nguoiSoan), ghiChu: rong(d.ghiChu),
    });
  });
  return kq;
}

/* ======================= 2. LỖI SAI THỰC TẾ (sổ ghi nhanh) ======================= */

export interface LoiThucTeNap {
  dong: number; ngay: string; lop: string; maCau: string | null; kiNang: string | null; deBai: string;
  dapAnDung: string; traLoi: string; soHS: number; giaiThich: string | null; maDoan: string | null;
}

/** Ngày dạng 09/12/2026, 2026-12-09 hoặc số ngày kiểu Excel → "2026-12-09". */
export function docNgay(v: string): string | null {
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  if (m) {
    const [d, t, n] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const x = new Date(Date.UTC(n, t - 1, d));
    return x.getUTCDate() === d && x.getUTCMonth() === t - 1 ? x.toISOString().slice(0, 10) : null;
  }
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (m) return docNgay(`${m[3]}/${m[2]}/${m[1]}`);
  if (/^\d{5}(\.0+)?$/.test(v)) return new Date(Date.UTC(1899, 11, 30) + Number(v) * 86400000).toISOString().slice(0, 10);
  return null;
}

export function kiemTraLoiThucTe(dongs: Array<Record<string, unknown>>, dm: DanhMucNap, homNay = new Date(), dongDau = 2): KetQuaNap<LoiThucTeNap> {
  const kq: KetQuaNap<LoiThucTeNap> = { hopLe: [], loi: [], canhBao: [], boQua: 0 };
  dongs.forEach((tho, i) => {
    const dong = dongDau + i;
    const d = theoKhoa(tho, COT_LOI_THUC_TE);
    if (!duocNap(d)) { kq.boQua++; return; }
    const loiTruoc = kq.loi.length;
    const T = (k: string) => tieuDe(COT_LOI_THUC_TE, k);
    kiemTraChung(d, COT_LOI_THUC_TE, dong, kq.loi, kq.canhBao);
    const ngay = d.ngay ? docNgay(d.ngay) : null;
    if (d.ngay && !ngay) kq.loi.push({ dong, cot: T('ngay'), thongBao: 'Ngày viết dạng 09/12/2026' });
    if (ngay && ngay > homNay.toISOString().slice(0, 10)) kq.loi.push({ dong, cot: T('ngay'), thongBao: 'Ngày ở tương lai' });
    const so = Number((d.soHS ?? '').replace(',', '.'));
    if (d.soHS && (!Number.isInteger(so) || so < 1 || so > 60)) kq.loi.push({ dong, cot: T('soHS'), thongBao: 'Số học sinh là số tự nhiên từ 1 đến 60' });
    if (d.kiNang && !dm.kiNang.has(d.kiNang)) kq.loi.push({ dong, cot: T('kiNang'), thongBao: `Không có kĩ năng ${d.kiNang}` });
    const maDoan = d.maDoan ? d.maDoan.toUpperCase() : null;
    if (maDoan && !dm.maSaiLam.has(maDoan)) kq.canhBao.push({ dong, cot: T('maDoan'), thongBao: `Mã ${maDoan} chưa có trong ngân hàng — dòng này vào hàng chờ "lỗi chưa có mã"` });
    if (d.traLoi && d.dapAnDung && chuanHoaOpenEdu(d.traLoi) === chuanHoaOpenEdu(d.dapAnDung)) kq.loi.push({ dong, cot: T('traLoi'), thongBao: 'Câu trả lời trùng đáp án đúng' });
    if (kq.loi.length > loiTruoc) return;
    kq.hopLe.push({
      dong, ngay: ngay!, lop: d.lop, maCau: d.maCau || null, kiNang: d.kiNang || null, deBai: d.deBai, dapAnDung: d.dapAnDung,
      traLoi: d.traLoi, soHS: so, giaiThich: d.giaiThich || null, maDoan: maDoan && dm.maSaiLam.has(maDoan) ? maDoan : null,
    });
  });
  return kq;
}

/* ======================= 3. CÂU HỎI ======================= */

export interface CauHoiNap {
  dong: number; ma: string; kiNang: string; bai: string | null; muc: 1 | 2 | 3; deBai: string; donVi: string | null;
  kieu: (typeof KIEU_CAU)[number]; dapAnDung: string; may: CauHoi | null;
  dapAnSai: Array<{ dapAn: string; dapAnChuan: string; ma: string; nguon: 'giao-vien' | 'may'; ghiChu: string }>;
  openEdu: { type: string; payload: Record<string, unknown>; key: Record<string, unknown> };
}

const KIEU_THEO_DANG: Partial<Record<string, (typeof KIEU_CAU)[number]>> = { ps_so_sanh: 'Điền dấu', stp_so_sanh: 'Điền dấu', stp_sap_xep: 'Sắp xếp' };

export function kiemTraCauHoi(dongs: Array<Record<string, unknown>>, dm: DanhMucNap, maDaCo: Set<string> = new Set(), dongDau = 2): KetQuaNap<CauHoiNap> {
  const kq: KetQuaNap<CauHoiNap> = { hopLe: [], loi: [], canhBao: [], boQua: 0 };
  const maTrongFile = new Set<string>();
  dongs.forEach((tho, i) => {
    const dong = dongDau + i;
    const d = theoKhoa(tho, COT_CAU_HOI);
    if (!duocNap(d)) { kq.boQua++; return; }
    const loiTruoc = kq.loi.length;
    const T = (k: string) => tieuDe(COT_CAU_HOI, k);
    kiemTraChung(d, COT_CAU_HOI, dong, kq.loi, kq.canhBao, d.dang ? ['dapAnDung'] : []);
    const ma = (d.ma ?? '').toUpperCase();
    if (ma && !MA_HOP_LE.test(ma)) kq.loi.push({ dong, cot: T('ma'), thongBao: 'Mã câu chỉ gồm CHỮ IN HOA không dấu, số, gạch nối' });
    if (maTrongFile.has(ma)) kq.loi.push({ dong, cot: T('ma'), thongBao: `Mã câu ${ma} bị trùng trong file` });
    if (maDaCo.has(ma)) kq.canhBao.push({ dong, cot: T('ma'), thongBao: `Mã câu ${ma} đã có trong app — nạp sẽ thay bản cũ` });
    maTrongFile.add(ma);
    if (d.kiNang && !dm.kiNang.has(d.kiNang)) kq.loi.push({ dong, cot: T('kiNang'), thongBao: `Không có kĩ năng ${d.kiNang} trên OPEN-EDU` });
    const muc = Number(d.muc);
    if (d.muc && ![1, 2, 3].includes(muc)) kq.loi.push({ dong, cot: T('muc'), thongBao: 'Mức là 1, 2 hoặc 3' });
    const kieu = d.kieu as (typeof KIEU_CAU)[number];
    if (d.kieu && !KIEU_CAU.includes(kieu)) kq.loi.push({ dong, cot: T('kieu'), thongBao: `Kiểu câu chỉ nhận: ${KIEU_CAU.join(', ')}` });

    // Dạng bài máy: app tự giải, tự đoán đáp án sai
    let may: CauHoi | null = null;
    if (d.dang || d.thamSo) {
      if (!d.dang) kq.loi.push({ dong, cot: T('dang'), thongBao: 'Có tham số nhưng chưa chọn dạng bài máy' });
      else {
        const r = docThamSo(d.dang, d.thamSo ?? '');
        if (r.loi) kq.loi.push({ dong, cot: T('thamSo'), thongBao: r.loi });
        else may = r.cau;
      }
    }
    let dapAnDung = d.dapAnDung ?? '';
    if (may) {
      const kqDung = chanDoan(may, dapAnDung || '?');
      if (!dapAnDung) dapAnDung = kqDung.dapAnDung;
      else if (!kqDung.dung) kq.loi.push({ dong, cot: T('dapAnDung'), thongBao: `Đáp án đúng ghi "${dapAnDung}" nhưng máy tính ra "${kqDung.dapAnDung}" — xem lại đáp án hoặc tham số` });
      const nen = KIEU_THEO_DANG[may.dang];
      if (nen && kieu !== nen) kq.loi.push({ dong, cot: T('kieu'), thongBao: `Dạng bài này cần kiểu câu "${nen}"` });
      if (!nen && (kieu === 'Điền dấu' || kieu === 'Sắp xếp')) kq.loi.push({ dong, cot: T('kieu'), thongBao: 'Dạng bài máy này là câu điền số — chọn "Điền đáp án" hoặc "Trắc nghiệm"' });
    }

    // Đáp án sai giáo viên tự thêm
    const saiGV: CauHoiNap['dapAnSai'] = [];
    for (const n of [1, 2, 3]) {
      const s = d[`sai${n}`], m = (d[`ma${n}`] ?? '').toUpperCase();
      if (!s && !m) continue;
      if (!s) { kq.loi.push({ dong, cot: T(`sai${n}`), thongBao: 'Có mã sai nhưng chưa ghi đáp án sai' }); continue; }
      if (!m) { kq.loi.push({ dong, cot: T(`ma${n}`), thongBao: 'Đáp án sai cần ghi mã sai lầm' }); continue; }
      if (!dm.maSaiLam.has(m)) kq.canhBao.push({ dong, cot: T(`ma${n}`), thongBao: `Mã ${m} chưa có trong ngân hàng — nên nạp tình huống cho mã này` });
      if (dapAnDung && chuanHoaOpenEdu(s) === chuanHoaOpenEdu(dapAnDung)) kq.loi.push({ dong, cot: T(`sai${n}`), thongBao: `"${s}" trùng đáp án đúng` });
      else if (may) {
        const cd = chanDoan(may, s);
        if (cd.dung) kq.loi.push({ dong, cot: T(`sai${n}`), thongBao: `"${s}" thật ra đúng (bằng đáp án đúng)` });
        else if (cd.ma.length && !cd.ma.includes(m)) kq.canhBao.push({ dong, cot: T(`ma${n}`), thongBao: `Máy đoán "${s}" là ${cd.ma.join(' hoặc ')}, thầy/cô ghi ${m}` });
      }
      saiGV.push({ dapAn: s, dapAnChuan: chuanHoaOpenEdu(s), ma: m, nguon: 'giao-vien', ghiChu: '' });
    }
    // Câu sắp xếp: khóa là dãy đã chuẩn hóa từng số, nối bằng ;
    const chuan = (v: string) => (may?.dang === 'stp_sap_xep' ? v.split(';').map((x) => chuanHoaOpenEdu(x)).join(';') : chuanHoaOpenEdu(v));
    const saiMay = may ? duDoanSai(may).map((x) => ({ dapAn: x.dapAn.viet, dapAnChuan: chuan(x.dapAn.viet), ma: x.ma, nguon: 'may' as const, ghiChu: x.ghiChu })) : [];
    const tatCaSai = [...saiGV, ...saiMay.filter((x) => !saiGV.some((g) => g.dapAnChuan === x.dapAnChuan))];
    if (kieu === 'Trắc nghiệm' && tatCaSai.length === 0) kq.loi.push({ dong, cot: T('sai1'), thongBao: 'Câu trắc nghiệm cần ít nhất một đáp án sai (tự ghi hoặc chọn dạng bài máy)' });
    if (!may && !saiGV.length) kq.canhBao.push({ dong, cot: T('dang'), thongBao: 'Câu chưa có đáp án sai nào: app sẽ không nhận diện được sai lầm ở câu này' });
    if (kq.loi.length > loiTruoc) return;

    // Gói câu hỏi theo dạng OPEN-EDU (chỉ dùng các mã đã có trên OPEN-EDU)
    const coSan = (m: string) => dm.maSaiLam.get(m) === 'co-san';
    let openEdu: CauHoiNap['openEdu'];
    if (may) {
      openEdu = xuatOpenEdu(may, { kieu: kieu === 'Trắc nghiệm' ? 'MCQ' : 'SHORT_ANSWER' });
      if (openEdu.type === 'SHORT_ANSWER') {
        const bang = openEdu.key.misconceptions as Record<string, string>;
        for (const g of saiGV) if (coSan(g.ma)) bang[chuanHoaOpenEdu(g.dapAn)] = g.ma;
      }
    } else if (kieu === 'Trắc nghiệm') {
      const pa = [{ text: dapAnDung, ma: '' }, ...saiGV.map((g) => ({ text: g.dapAn, ma: g.ma }))];
      const options = pa.map((p, j) => ({ id: 'ABCD'[j], text: p.text, ...(coSan(p.ma) ? { misconception: p.ma } : {}) }));
      openEdu = { type: 'MCQ', payload: { options }, key: { correct: 'A', misconceptions: Object.fromEntries(options.filter((o) => 'misconception' in o).map((o) => [o.id, (o as { misconception: string }).misconception])) } };
    } else {
      openEdu = { type: 'SHORT_ANSWER', payload: {}, key: { accepted: [dapAnDung], misconceptions: Object.fromEntries(saiGV.filter((g) => coSan(g.ma)).map((g) => [chuanHoaOpenEdu(g.dapAn), g.ma])) } };
    }
    kq.hopLe.push({
      dong, ma, kiNang: d.kiNang, bai: d.bai || null, muc: muc as 1 | 2 | 3, deBai: d.deBai, donVi: d.donVi || null,
      kieu, dapAnDung, may, dapAnSai: tatCaSai, openEdu,
    });
  });
  return kq;
}
