// Số học chính xác bằng phân số BigInt — không dùng số thực để tránh sai số kiểu 0,1 + 0,2.
// Chạy được trên Deno (Edge Function của Supabase), Node 22+ và trình duyệt.

export type PS = { n: bigint; d: bigint }; // luôn tối giản, mẫu dương

const tuyetDoi = (x: bigint) => (x < 0n ? -x : x);

export function ucln(a: bigint, b: bigint): bigint {
  a = tuyetDoi(a);
  b = tuyetDoi(b);
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}
export const bcnn = (a: bigint, b: bigint) => (a / ucln(a, b)) * b;

export function ps(n: bigint | number, d: bigint | number = 1n): PS {
  let N = BigInt(n);
  let D = BigInt(d);
  if (D === 0n) throw new Error('Mẫu số bằng 0');
  if (D < 0n) { N = -N; D = -D; }
  const g = ucln(N, D) || 1n;
  return { n: N / g, d: D / g };
}
export const cong = (a: PS, b: PS) => ps(a.n * b.d + b.n * a.d, a.d * b.d);
export const tru = (a: PS, b: PS) => ps(a.n * b.d - b.n * a.d, a.d * b.d);
export const nhan = (a: PS, b: PS) => ps(a.n * b.n, a.d * b.d);
export const chia = (a: PS, b: PS) => ps(a.n * b.d, a.d * b.n);
export const soSanh = (a: PS, b: PS): -1 | 0 | 1 => {
  const x = a.n * b.d - b.n * a.d;
  return x < 0n ? -1 : x > 0n ? 1 : 0;
};
export const bang = (a: PS, b: PS) => a.n === b.n && a.d === b.d;
export const laSoNguyen = (a: PS) => a.d === 1n;
export const mu10 = (k: number) => 10n ** BigInt(k);
export const luyThua10 = (k: number): PS => (k >= 0 ? ps(mu10(k)) : ps(1n, mu10(-k)));

/** Phân số có viết được thành số thập phân hữu hạn không (mẫu chỉ có thừa số 2 và 5). */
export function laThapPhanHuuHan(a: PS): boolean {
  let d = a.d;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  return d === 1n;
}

/** Đọc số kiểu Việt Nam: "3,25" hoặc "3.25" (khi chỉ có một dấu chấm và không phải dấu nghìn). */
export function docSo(s: string): PS {
  const t = s.trim().replace(/\s/g, '');
  const m = /^([-+]?)(\d+)(?:[,.](\d+))?$/.exec(t);
  if (!m) throw new Error(`Không đọc được số: "${s}"`);
  const [, dau, nguyen, le = ''] = m;
  const v = ps(BigInt(nguyen + le), mu10(le.length));
  return dau === '-' ? ps(-v.n, v.d) : v;
}

/** Số chữ số ở phần thập phân của một số viết dạng chuỗi ("3,50" → 2). */
export const soChuSoThapPhan = (s: string) => {
  const m = /[,.](\d+)$/.exec(s.trim());
  return m ? m[1].length : 0;
};
/** Bỏ dấu phẩy, coi như số tự nhiên ("3,05" → 305n). */
export const boDauPhay = (s: string) => BigInt(s.trim().replace(/[,.]/g, ''));

/** Viết số thập phân kiểu Việt Nam ("1,25"), bỏ số 0 thừa ở cuối. Trả null nếu không hữu hạn. */
export function vietThapPhan(a: PS, toiDa = 12): string | null {
  if (!laThapPhanHuuHan(a)) return null;
  const am = a.n < 0n;
  const n = tuyetDoi(a.n);
  for (let k = 0; k <= toiDa; k++) {
    const p = mu10(k);
    if ((n * p) % a.d === 0n) {
      const so = ((n * p) / a.d).toString().padStart(k + 1, '0');
      const nguyen = so.slice(0, so.length - k);
      const le = so.slice(so.length - k);
      return (am ? '-' : '') + (k === 0 ? nguyen : `${nguyen},${le}`);
    }
  }
  return null;
}

/** Viết phân số "a/b" (số nguyên thì viết số nguyên). */
export const vietPhanSo = (a: PS) => (a.d === 1n ? a.n.toString() : `${a.n}/${a.d}`);

/** Viết theo kiểu phù hợp: số thập phân nếu được, không thì phân số. */
export const vietSo = (a: PS) => vietThapPhan(a) ?? vietPhanSo(a);

/** Làm tròn nửa lên tới k chữ số thập phân (k ≥ 0), số không âm. */
export function lamTron(a: PS, k: number): PS {
  const p = mu10(k);
  const x = a.n * p * 2n + a.d; // floor((a*p) + 1/2)
  const q = x / (2n * a.d);
  return ps(q, p);
}
/** Cắt bỏ (làm tròn xuống) tới k chữ số thập phân, số không âm. */
export function catBo(a: PS, k: number): PS {
  const p = mu10(k);
  return ps((a.n * p) / a.d, p);
}

/** Thừa số nguyên tố nhỏ nhất của n (n ≥ 2). */
export function thuaSoNhoNhat(n: bigint): bigint {
  n = tuyetDoi(n);
  for (let p = 2n; p * p <= n; p++) if (n % p === 0n) return p;
  return n;
}
