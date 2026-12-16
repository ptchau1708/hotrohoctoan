// Đổi đề bài thành câu để máy đọc to: "2 1/3" → "2 và 1 phần 3", "4,5 : 0,5" → "4,5 chia 0,5", "1 : 500" (tỉ lệ) → "1 phần 500".
export function loiDoc(de: string): string {
  return de
    .replace(/Điền dấu >, <, = ?:/g, 'Điền dấu lớn hơn, bé hơn hoặc bằng vào chỗ chấm:')
    .replace(/tỉ lệ (\d+) : ([\d ]+\d)/g, (_, a: string, b: string) => `tỉ lệ ${a} phần ${b.replace(/ /g, '')}`)
    .replace(/(\d+) (\d+)\/(\d+)/g, '$1 và $2 phần $3')
    .replace(/(\d+|…)\/(\d+)/g, (_, a: string, b: string) => `${a === '…' ? 'chỗ chấm' : a} phần ${b}`)
    .replace(/(\d) (?=\d{3}\b)/g, '$1')
    .replace(/ : /g, ' chia ')
    .replace(/×/g, ' nhân ')
    .replace(/−/g, ' trừ ')
    .replace(/\+/g, ' cộng ')
    .replace(/…/g, ' chỗ chấm ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type ManhDe = { loai: 'chu'; chu: string } | { loai: 'ps'; nguyen?: string; tu: string; mau: string };

/** Tách đề bài để vẽ phân số chồng tử/mẫu; hỗn số "2 1/3" giữ phần nguyên đi kèm. */
export function tachDe(de: string): ManhDe[] {
  const ra: ManhDe[] = [];
  const re = /(?:(\d+) )?(\d+|…)\/(\d+)/g;
  let cuoi = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(de))) {
    // "1 1/3": chỉ coi là hỗn số khi tử là số (không phải "…")
    const nguyen = m[1] && m[2] !== '…' ? m[1] : undefined;
    const batDau = nguyen ? m.index : m.index + (m[1] ? m[1].length + 1 : 0);
    if (batDau > cuoi) ra.push({ loai: 'chu', chu: de.slice(cuoi, batDau) });
    ra.push({ loai: 'ps', nguyen, tu: m[2], mau: m[3] });
    cuoi = m.index + m[0].length;
  }
  if (cuoi < de.length) ra.push({ loai: 'chu', chu: de.slice(cuoi) });
  return ra;
}
