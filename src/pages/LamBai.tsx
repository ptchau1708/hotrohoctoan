import { useState } from 'react';
import { Button, Card, ProgressBar, SpeakButton, sfx } from '../ui';
import { CAI_DAT_MAC_DINH, cauTiepTheo, ghiTraLoi } from '../../engine/chan-doan-nguoc.ts';
import { CAU, DO_THI, cham, kieuNhap, tenChuDe, type BaiDaLuu } from '../lib/sang-loc-thu';
import { loiDoc } from '../lib/loi-doc';
import { DeBai } from '../components/DeBai';
import { ChonDau, ONhapSo, XepThuTu } from '../components/OTraLoi';

export function LamBai({ bai, onCapNhat, onDung }: { bai: BaiDaLuu; onCapNhat: (b: BaiDaLuu) => void; onDung: () => void }) {
  const can = cauTiepTheo(bai.tt, DO_THI)!;
  const c = CAU.get(can.cau)!;
  // key theo mã câu: sang câu mới thì ô trả lời tự trống lại
  return <MotCau key={c.id} bai={bai} cauId={c.id} kiNang={can.kiNang} onCapNhat={onCapNhat} onDung={onDung} />;
}

function MotCau({ bai, cauId, kiNang, onCapNhat, onDung }: { bai: BaiDaLuu; cauId: string; kiNang: string; onCapNhat: (b: BaiDaLuu) => void; onDung: () => void }) {
  const c = CAU.get(cauId)!;
  const kieu = kieuNhap(c);
  const [traLoi, datTraLoi] = useState('');
  const [daXep, datDaXep] = useState<string[]>([]);
  const [nhacLai, datNhacLai] = useState(false);

  const cacSo = c.may.dang === 'stp_sap_xep' ? c.may.cacSo : [];
  const cauTra = kieu === 'day' ? daXep.join('; ') : traLoi.trim();
  const duDe = kieu === 'day' ? daXep.length === cacSo.length : cauTra.length > 0;
  const toiDa = CAI_DAT_MAC_DINH.toiDaCauMotPhien;

  const gui = () => {
    if (!duDe) return;
    const kq = cham(c.id, cauTra);
    if (!kq.docDuoc) { sfx.tryAgain(); datNhacLai(true); return; }
    sfx.tap();
    onCapNhat({
      ...bai,
      tt: ghiTraLoi(bai.tt, DO_THI, { kiNang, cau: c.id, dung: kq.dung, ma: kq.ma }),
      nhatKy: [...bai.nhatKy, { cau: c.id, traLoi: cauTra }],
    });
  };

  return (
    <div className="ht-trang">
      <div className="ht-tiendo">
        <span className="k-small k-muted">{tenChuDe(bai.chuDe)} · Câu {bai.tt.cauPhienNay + 1}</span>
        <ProgressBar value={bai.tt.cauPhienNay / toiDa} label={`Đã làm ${bai.tt.cauPhienNay} câu, nhiều nhất ${toiDa} câu`} color="var(--k-sea)" />
      </div>

      <Card className="ht-cau">
        <div className="ht-cau__dau">
          <DeBai de={c.deBai} />
          <SpeakButton text={loiDoc(c.deBai)} label="Nghe đề" />
        </div>
        {kieu === 'so' && <ONhapSo giaTri={traLoi} onDoi={(s) => { datTraLoi(s); datNhacLai(false); }} donVi={c.donVi} onGui={gui} />}
        {kieu === 'dau' && <ChonDau giaTri={traLoi} onDoi={datTraLoi} />}
        {kieu === 'day' && <XepThuTu cacSo={cacSo} daXep={daXep} onDoi={datDaXep} />}
        {nhacLai && (
          <p className="ht-nhaclai" role="status">
            Mình chưa đọc được cách viết này. Em xem lại nhé: phân số viết 3/4, hỗn số viết 2 1/3, số thập phân dùng dấu phẩy như 2,5.
          </p>
        )}
      </Card>

      <div className="ht-hang-nut">
        <Button variant="ghost" onClick={onDung}>Dừng, lát làm tiếp</Button>
        <Button size="lg" onClick={gui} disabled={!duDe}>Trả lời</Button>
      </div>
    </div>
  );
}
