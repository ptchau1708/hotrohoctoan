// Bài khởi động (sàng lọc) — CHẾ ĐỘ CHẠY THỬ: câu hỏi, đáp án và việc chấm nằm ngay trong trình duyệt.
// Khi chạy thật, phần chấm và chẩn đoán chuyển sang Edge Function (học sinh không được đọc đáp án),
// nhưng vẫn gọi đúng các hàm dưới đây của engine/.
import { CAU_SANG_LOC, type CauSangLoc } from '../../data/cau-sang-loc.ts';
import prereqs from '../../data/openedu_prereqs_lop5.json';
import maOpenEdu from '../../data/openedu_misconceptions.json';
import kiNangOpenEdu from '../../data/openedu_skills.json';
import { MA_SAI_LAM } from '../../engine/ma-sai-lam.ts';
import { chanDoan } from '../../engine/quy-tac-sai.ts';
import { dungDoThi, kiNangDinh, type DoThiKiNang, type TrangThaiChanDoan } from '../../engine/chan-doan-nguoc.ts';

export const DO_THI: DoThiKiNang = dungDoThi({
  tienQuyet: prereqs.prereqs,
  cau: CAU_SANG_LOC,
  maSaiLam: MA_SAI_LAM.map((m) => {
    const oe = maOpenEdu.find((x) => x.code === m.ma);
    return { ma: m.ma, kiNang: oe?.skill_code ?? m.kiNang, kiNangGoc: oe?.root_skill };
  }),
});

export const CAU = new Map<string, CauSangLoc>(CAU_SANG_LOC.map((c) => [c.id, c]));

const TEN = new Map<string, string>(kiNangOpenEdu.map((k) => [k.code, k.short]));
const LOP = new Map<string, number>(kiNangOpenEdu.map((k) => [k.code, k.grade]));
/** Tên ngắn của kĩ năng; kĩ năng không thuộc lớp 5 ghi thêm lớp (nhiều kĩ năng lớp 4 trùng tên lớp 5). */
export const tenKiNang = (ma: string) => {
  const lop = LOP.get(ma);
  return (TEN.get(ma) ?? ma) + (lop && lop !== 5 ? ` (lớp ${lop})` : '');
};
export const moTaMa = (ma: string) => MA_SAI_LAM.find((m) => m.ma === ma)?.moTa ?? ma;

export interface ChuDe { ma: string; ten: string }
export const CHU_DE: ChuDe[] = [
  { ma: 'T5.PS', ten: 'Phân số' },
  { ma: 'T5.STP', ten: 'Số thập phân' },
  { ma: 'T5.STPPT', ten: 'Các phép tính với số thập phân' },
  { ma: 'T5.TSPT', ten: 'Tỉ số. Tỉ số phần trăm' },
];
export const TAT_CA = 'tat-ca';

/** Kĩ năng bắt đầu của bài khởi động: các kĩ năng "đỉnh" của từng chủ đề, theo thứ tự trong sách. */
export function mucTieu(chuDe: string): string[] {
  const nhom = chuDe === TAT_CA ? CHU_DE.map((c) => c.ma) : [chuDe];
  const thuTu = [...new Set(CAU_SANG_LOC.map((c) => c.kiNang))];
  return nhom.flatMap((cd) => kiNangDinh(DO_THI, thuTu.filter((k) => k.startsWith(cd + '.'))));
}

export type KieuNhap = 'so' | 'dau' | 'day';
export function kieuNhap(c: CauSangLoc): KieuNhap {
  if (c.may.dang === 'ps_so_sanh' || c.may.dang === 'stp_so_sanh') return 'dau';
  if (c.may.dang === 'stp_sap_xep') return 'day';
  return 'so';
}

export function cham(cauId: string, traLoi: string) {
  const c = CAU.get(cauId);
  if (!c) throw new Error(`Không có câu ${cauId}`);
  const kq = chanDoan(c.may, traLoi);
  return { dung: kq.dung, ma: kq.ma, docDuoc: kq.docDuoc };
}

/* ---- Lưu trên máy (chế độ chạy thử) để thử "phiên sau" ---- */
const KHOA = 'hotrotoan.sang-loc-thu.v1';
export const tenChuDe = (ma: string) => (ma === TAT_CA ? 'Cả 4 chủ đề' : CHU_DE.find((c) => c.ma === ma)?.ten ?? ma);
/** nhatKy: câu trả lời đúng như em gõ, để thầy/cô xem lại. */
export interface BaiDaLuu { chuDe: string; tt: TrangThaiChanDoan; nhatKy: Array<{ cau: string; traLoi: string }> }

export function docBaiDaLuu(): BaiDaLuu | null {
  try {
    const s = localStorage.getItem(KHOA);
    return s ? (JSON.parse(s) as BaiDaLuu) : null;
  } catch {
    return null;
  }
}
export function luuBai(b: BaiDaLuu | null): void {
  try {
    if (b) localStorage.setItem(KHOA, JSON.stringify(b));
    else localStorage.removeItem(KHOA);
  } catch {
    /* máy chặn bộ nhớ: vẫn làm bài được, chỉ không nhớ sang lần sau */
  }
}
