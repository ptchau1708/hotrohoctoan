// Tạo sql/test/05_du_lieu_nap.sql: dữ liệu nạp thật (từ các file mẫu Excel, qua bộ kiểm tra) để thử các hàm RPC.
import { readFileSync, writeFileSync } from 'node:fs';
import { MA_SAI_LAM } from '../engine/ma-sai-lam.ts';
import { kiemTraCauHoi, kiemTraLoiThucTe, kiemTraTinhHuong } from '../engine/nap-mau.ts';
const goc = new URL('..', import.meta.url);
const kn = JSON.parse(readFileSync(new URL('data/openedu_skills.json', goc), 'utf8')) as Array<{ code: string }>;
const ex = JSON.parse(readFileSync(new URL('data/doc-excel.json', goc), 'utf8')) as Record<string, Array<Record<string, string>>>;
const dm = { kiNang: new Set(kn.map((k) => k.code)), maSaiLam: new Map(MA_SAI_LAM.map((m) => [m.ma, m.trangThai] as const)) };
const co = (ds: Array<Record<string, string>>) => ds.map((d) => ({ ...d, 'Nạp?': 'Có' }));
const th = kiemTraTinhHuong(co(ex['Mau-nap-tinh-huong-sai.xlsx|Tình huống sai']), dm);
const lt = kiemTraLoiThucTe(co(ex['Mau-nap-tinh-huong-sai.xlsx|Lỗi sai thực tế']), dm, new Date('2026-12-09T12:00:00Z'));
const ch = kiemTraCauHoi(co(ex['Mau-nap-cau-hoi.xlsx|Câu hỏi']), dm);
for (const k of [th, lt, ch]) if (k.loi.length) throw new Error(JSON.stringify(k.loi));
const dong = (ten: string, v: unknown) => `insert into public.du_lieu_thu values ('${ten}', $j$${JSON.stringify(v)}$j$);`;
writeFileSync(new URL('sql/test/05_du_lieu_nap.sql', goc), [
  'create table public.du_lieu_thu (ten text primary key, data jsonb); grant select on public.du_lieu_thu to authenticated;',
  dong('tinh_huong', th.hopLe), dong('bao_cao_th', { canhBao: th.canhBao }), dong('loi_thuc_te', lt.hopLe), dong('cau_hoi', ch.hopLe), '',
].join('\n'));
console.log('ok', th.hopLe.length, lt.hopLe.length, ch.hopLe.length);
