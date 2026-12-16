import { useState } from 'react';
import { batDauChanDoan, cauTiepTheo, phienMoi } from '../engine/chan-doan-nguoc.ts';
import { DO_THI, docBaiDaLuu, luuBai, mucTieu, type BaiDaLuu } from './lib/sang-loc-thu';
import { ChonChuDe } from './pages/ChonChuDe';
import { LamBai } from './pages/LamBai';
import { KetQua } from './pages/KetQua';

type Man = 'chon' | 'lam';

export function App() {
  const [bai, datBai] = useState<BaiDaLuu | null>(() => docBaiDaLuu());
  const [man, datMan] = useState<Man>('chon');

  const capNhat = (b: BaiDaLuu | null) => { luuBai(b); datBai(b); };

  const batDau = (chuDe: string) => {
    capNhat({ chuDe, tt: batDauChanDoan(mucTieu(chuDe), DO_THI), nhatKy: [] });
    datMan('lam');
  };
  const lamTiep = () => {
    if (!bai) return;
    // Hết lượt câu của phiên trước thì mở phiên mới; đang dở giữa phiên thì làm tiếp phiên đó.
    if (!cauTiepTheo(bai.tt, DO_THI)) capNhat({ ...bai, tt: phienMoi(bai.tt) });
    datMan('lam');
  };

  let noiDung;
  if (man === 'chon' || !bai) noiDung = <ChonChuDe baiCu={bai} onBatDau={batDau} onLamTiep={lamTiep} />;
  else if (cauTiepTheo(bai.tt, DO_THI)) noiDung = <LamBai bai={bai} onCapNhat={capNhat} onDung={() => datMan('chon')} />;
  else noiDung = <KetQua bai={bai} onLamTiep={lamTiep} onVe={() => datMan('chon')} />;

  return (
    <div className="k-shell ht-app">
      <header className="ht-dau">
        <span className="ht-dau__ten">Hỗ trợ học toán</span>
        <span className="ht-nhan" title="Chấm ngay trên máy, chưa nối với OPEN-EDU; kết quả chỉ lưu trên máy này.">Bản chạy thử</span>
      </header>
      <main className="ht-than">{noiDung}</main>
    </div>
  );
}
