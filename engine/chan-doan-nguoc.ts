// Chẩn đoán ngược (kế hoạch, mục 5): tìm LỖ HỔNG GỐC của học sinh trên bản đồ kĩ năng OPEN-EDU.
//
//   1. Bắt đầu ở kĩ năng mục tiêu. Hỏi tối đa 3 câu (Mức 1 → 3).
//      Đúng từ 2 câu → ĐẠT, dừng nhánh. Sai từ 2 câu → CHƯA ĐẠT, xuống từng kĩ năng tiên quyết.
//      (Hai câu đầu cùng đúng hoặc cùng sai thì đã đủ kết luận, không hỏi câu thứ 3.)
//   2. Lỗ hổng gốc = kĩ năng chưa đạt mà mọi tiên quyết CÓ CÂU HỎI đều đã đạt.
//      Tiên quyết chưa có câu (thường là kĩ năng lớp 4 trở xuống) được ghi kèm để giáo viên xem.
//   3. Mỗi phiên tối đa 15 câu; phần chưa hỏi để dành cho phiên sau (trạng thái lưu được dạng JSON).
//   4. Đáp án sai khớp một mã sai lầm → kĩ năng mà mã đó chỉ tới được hỏi NGAY sau kĩ năng đang hỏi,
//      trước cả các tiên quyết (nhảy thẳng, không dò lần lượt). Kĩ năng đó chưa có câu thì ghi "nghi ngờ".
//
// Mọi hàm đều thuần: nhận trạng thái cũ, trả trạng thái mới, không sửa đầu vào. Chạy được trên
// Edge Function (Deno), Node và trình duyệt. Ngưỡng nằm trong CaiDatChanDoan để giáo viên chỉnh.

export type KetLuan = 'dat' | 'chua-dat';

/** Dữ liệu cố định của một lần chẩn đoán. */
export interface DoThiKiNang {
  /** kĩ năng → các kĩ năng tiên quyết (v2.skills.prereqs, qua view hotrotoan.openedu_skills) */
  tienQuyet: Readonly<Record<string, readonly string[]>>;
  /** kĩ năng → mã câu sàng lọc, theo thứ tự hỏi (Mức 1 → Mức 3). Kĩ năng không có trong đây = chưa có câu. */
  cau: Readonly<Record<string, readonly string[]>>;
  /** mã sai lầm → kĩ năng mà mã chỉ tới (kĩ năng gốc nếu có, không thì kĩ năng gắn với mã) */
  kiNangCuaMa: Readonly<Record<string, string>>;
}

export interface CaiDatChanDoan {
  toiDaCauMotPhien: number;
  soCauMotKiNang: number;
  /** số câu đúng (hoặc sai) đủ để kết luận một kĩ năng */
  nguong: number;
}
export const CAI_DAT_MAC_DINH: Readonly<CaiDatChanDoan> = { toiDaCauMotPhien: 15, soCauMotKiNang: 3, nguong: 2 };

export interface TraLoi {
  kiNang: string;
  cau: string;
  dung: boolean;
  /** mã sai lầm khớp với đáp án (từ chanDoan của bộ quy tắc sai); rỗng nếu đúng hoặc sai lạ */
  ma: readonly string[];
}

export interface TrangThaiChanDoan {
  mucTieu: string[];
  /** kĩ năng chờ hỏi; phần tử đầu tiên chưa kết luận là kĩ năng đang hỏi */
  hangDoi: string[];
  /** kĩ năng do mã sai lầm chỉ tới, gom trong lúc hỏi kĩ năng hiện tại; được đưa lên đầu hàng khi kết luận xong */
  nhayToi: string[];
  /** mọi câu trả lời đã ghi, qua mọi phiên */
  traLoi: TraLoi[];
  ketLuan: Record<string, KetLuan>;
  /** kĩ năng CHƯA CÓ CÂU mà đáp án sai chỉ tới → các mã sai lầm làm bằng chứng */
  nghiNgo: Record<string, string[]>;
  cauPhienNay: number;
}

export interface CauCanHoi { kiNang: string; cau: string; thuTuTrongKiNang: number }

export interface LoHongGoc {
  kiNang: string;
  /** tiên quyết chưa có câu hỏi: có thể lỗ hổng nằm sâu hơn, giáo viên kiểm tra thêm */
  tienQuyetChuaCoCau: string[];
  /** mã sai lầm học sinh mắc ở kĩ năng này */
  maSaiLam: string[];
}

export interface TongKetChanDoan {
  xong: boolean;
  hetLuotPhienNay: boolean;
  soCauDaHoi: number;
  dat: string[];
  chuaDat: string[];
  loHongGoc: LoHongGoc[];
  /** kĩ năng chưa đạt nhưng còn tiên quyết chưa hỏi xong (cần phiên sau) */
  chuaDatChuaRoGoc: string[];
  /** kĩ năng còn phải hỏi ở phiên sau, theo thứ tự */
  conPhaiHoi: string[];
  nghiNgo: Array<{ kiNang: string; maSaiLam: string[] }>;
  mucTieuChuaCoCau: string[];
}

const coCau = (dt: DoThiKiNang, k: string) => (dt.cau[k]?.length ?? 0) > 0;
const khongTrung = (ds: string[]) => [...new Set(ds)];

/** Bắt đầu một lần chẩn đoán. `daBiet`: kết luận có sẵn (ví dụ kĩ năng đã "vững" trên OPEN-EDU) để khỏi hỏi lại. */
export function batDauChanDoan(mucTieu: readonly string[], dt: DoThiKiNang, daBiet: Readonly<Record<string, KetLuan>> = {}): TrangThaiChanDoan {
  const mt = khongTrung([...mucTieu]);
  return {
    mucTieu: mt,
    hangDoi: mt.filter((k) => coCau(dt, k) && !daBiet[k]),
    nhayToi: [],
    traLoi: [],
    ketLuan: { ...daBiet },
    nghiNgo: {},
    cauPhienNay: 0,
  };
}

/** Sang phiên mới: giữ nguyên mọi kết quả, đếm lại số câu của phiên. */
export const phienMoi = (tt: TrangThaiChanDoan): TrangThaiChanDoan => ({ ...tt, cauPhienNay: 0 });

const kiNangDangHoi = (tt: TrangThaiChanDoan) => tt.hangDoi.find((k) => !tt.ketLuan[k]) ?? null;

/** Câu tiếp theo cần hỏi, hoặc null khi đã xong hay đã hết lượt câu của phiên. */
export function cauTiepTheo(tt: TrangThaiChanDoan, dt: DoThiKiNang, cd: CaiDatChanDoan = CAI_DAT_MAC_DINH): CauCanHoi | null {
  if (tt.cauPhienNay >= cd.toiDaCauMotPhien) return null;
  const k = kiNangDangHoi(tt);
  if (!k) return null;
  const daHoi = new Set(tt.traLoi.filter((t) => t.kiNang === k).map((t) => t.cau));
  const ds = dt.cau[k] ?? [];
  const i = ds.findIndex((c) => !daHoi.has(c));
  return i < 0 ? null : { kiNang: k, cau: ds[i], thuTuTrongKiNang: daHoi.size + 1 };
}

function ketLuanKiNang(tt: TrangThaiChanDoan, dt: DoThiKiNang, k: string, cd: CaiDatChanDoan): KetLuan | null {
  const ds = tt.traLoi.filter((t) => t.kiNang === k);
  const dung = ds.filter((t) => t.dung).length;
  const sai = ds.length - dung;
  if (dung >= cd.nguong) return 'dat';
  if (sai >= cd.nguong) return 'chua-dat';
  // Hết câu mà chưa đủ ngưỡng (kĩ năng có ít câu hơn quy định): nghiêng về "chưa đạt" khi hoà.
  if (ds.length >= Math.min(cd.soCauMotKiNang, dt.cau[k]?.length ?? 0)) return dung > sai ? 'dat' : 'chua-dat';
  return null;
}

/**
 * Ghi một câu trả lời đã chấm. Chỉ nhận câu mà cauTiepTheo vừa đưa ra; gửi lại đúng câu đã ghi thì
 * trả nguyên trạng thái (an toàn khi mạng chập chờn và trình duyệt gửi lại).
 */
export function ghiTraLoi(tt: TrangThaiChanDoan, dt: DoThiKiNang, tl: TraLoi, cd: CaiDatChanDoan = CAI_DAT_MAC_DINH): TrangThaiChanDoan {
  if (tt.traLoi.some((t) => t.kiNang === tl.kiNang && t.cau === tl.cau)) return tt;
  const can = cauTiepTheo(tt, dt, cd);
  if (!can || can.kiNang !== tl.kiNang || can.cau !== tl.cau) {
    throw new Error(`Câu ${tl.cau} (${tl.kiNang}) không phải câu đang hỏi${can ? ` — đang hỏi ${can.cau} (${can.kiNang})` : ''}`);
  }

  const moi: TrangThaiChanDoan = {
    ...tt,
    traLoi: [...tt.traLoi, { ...tl, ma: [...tl.ma] }],
    cauPhienNay: tt.cauPhienNay + 1,
    nhayToi: [...tt.nhayToi],
    nghiNgo: { ...tt.nghiNgo },
    ketLuan: { ...tt.ketLuan },
  };

  for (const ma of tl.ma) {
    const toi = dt.kiNangCuaMa[ma];
    if (!toi || toi === tl.kiNang || moi.ketLuan[toi]) continue;
    if (coCau(dt, toi)) {
      if (!moi.nhayToi.includes(toi)) moi.nhayToi.push(toi);
    } else {
      moi.nghiNgo[toi] = khongTrung([...(moi.nghiNgo[toi] ?? []), ma]);
    }
  }

  const kl = ketLuanKiNang(moi, dt, tl.kiNang, cd);
  if (!kl) return moi;
  moi.ketLuan[tl.kiNang] = kl;

  const chuaKetLuan = (k: string) => !moi.ketLuan[k] && coCau(dt, k);
  const len = moi.nhayToi.filter(chuaKetLuan);
  if (kl === 'chua-dat') len.push(...(dt.tienQuyet[tl.kiNang] ?? []).filter(chuaKetLuan));
  moi.hangDoi = khongTrung([...len, ...moi.hangDoi]).filter(chuaKetLuan);
  moi.nhayToi = [];
  return moi;
}

/** Kết quả để hiện cho giáo viên và để ghi vào hotrotoan.skill_states. */
export function tongKet(tt: TrangThaiChanDoan, dt: DoThiKiNang, cd: CaiDatChanDoan = CAI_DAT_MAC_DINH): TongKetChanDoan {
  const theoKetLuan = (v: KetLuan) => Object.keys(tt.ketLuan).filter((k) => tt.ketLuan[k] === v);
  const chuaDat = theoKetLuan('chua-dat');
  const loHongGoc: LoHongGoc[] = [];
  const chuaDatChuaRoGoc: string[] = [];
  for (const k of chuaDat) {
    const tq = dt.tienQuyet[k] ?? [];
    const tqCoCau = tq.filter((t) => coCau(dt, t));
    if (tqCoCau.some((t) => tt.ketLuan[t] === 'chua-dat')) continue; // lỗ hổng nằm sâu hơn
    if (tqCoCau.every((t) => tt.ketLuan[t] === 'dat')) {
      loHongGoc.push({
        kiNang: k,
        tienQuyetChuaCoCau: tq.filter((t) => !coCau(dt, t)),
        maSaiLam: khongTrung(tt.traLoi.filter((t) => t.kiNang === k).flatMap((t) => t.ma)),
      });
    } else chuaDatChuaRoGoc.push(k);
  }
  const conPhaiHoi = khongTrung([...tt.nhayToi, ...tt.hangDoi]).filter((k) => !tt.ketLuan[k] && coCau(dt, k));
  return {
    xong: conPhaiHoi.length === 0,
    hetLuotPhienNay: conPhaiHoi.length > 0 && tt.cauPhienNay >= cd.toiDaCauMotPhien,
    soCauDaHoi: tt.traLoi.length,
    dat: theoKetLuan('dat'),
    chuaDat,
    loHongGoc,
    chuaDatChuaRoGoc,
    conPhaiHoi,
    nghiNgo: Object.entries(tt.nghiNgo).filter(([k]) => !tt.ketLuan[k]).map(([kiNang, maSaiLam]) => ({ kiNang, maSaiLam })),
    mucTieuChuaCoCau: tt.mucTieu.filter((k) => !coCau(dt, k)),
  };
}

/**
 * Dựng đồ thị từ dữ liệu có sẵn.
 * - cau: câu sàng lọc (đã duyệt) với kĩ năng và mức; xếp Mức 1 → 3, cùng mức theo mã câu.
 * - maSaiLam: mã OPEN-EDU (kĩ năng gốc nếu có, không thì kĩ năng của mã) và mã đề xuất của app.
 */
export function dungDoThi(input: {
  tienQuyet: Readonly<Record<string, readonly string[]>>;
  cau: ReadonlyArray<{ id: string; kiNang: string; muc: number }>;
  maSaiLam: ReadonlyArray<{ ma: string; kiNang: string; kiNangGoc?: string | null }>;
}): DoThiKiNang {
  const cau: Record<string, string[]> = {};
  for (const c of [...input.cau].sort((a, b) => a.muc - b.muc || (a.id < b.id ? -1 : 1))) (cau[c.kiNang] ??= []).push(c.id);
  const kiNangCuaMa: Record<string, string> = {};
  for (const m of input.maSaiLam) kiNangCuaMa[m.ma] = m.kiNangGoc || m.kiNang;
  return { tienQuyet: input.tienQuyet, cau, kiNangCuaMa };
}

/**
 * Kĩ năng "đỉnh" của một nhóm (thường là một chủ đề): kĩ năng có câu hỏi và không là tiên quyết
 * (trực tiếp hay gián tiếp) của kĩ năng nào khác trong nhóm. Bắt đầu chẩn đoán ngược từ đây, giữ thứ tự đầu vào.
 */
export function kiNangDinh(dt: DoThiKiNang, nhom: readonly string[]): string[] {
  const trong = new Set(nhom.filter((k) => coCau(dt, k)));
  const duoi = new Set<string>();
  const di = (k: string, da: Set<string>) => {
    for (const t of dt.tienQuyet[k] ?? []) {
      if (da.has(t)) continue;
      da.add(t);
      if (trong.has(t)) duoi.add(t);
      di(t, da);
    }
  };
  for (const k of trong) di(k, new Set());
  return [...trong].filter((k) => !duoi.has(k));
}
