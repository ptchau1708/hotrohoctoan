import { Button, Card, SpeakButton, unlockAudio } from '../ui';
import { cauTiepTheo, tongKet } from '../../engine/chan-doan-nguoc.ts';
import { CHU_DE, DO_THI, TAT_CA, tenChuDe, type BaiDaLuu } from '../lib/sang-loc-thu';

const MAU = ['var(--k-sky)', 'var(--k-sea)', 'var(--k-ok)', 'var(--k-sun)'];
const LOI_CHAO = 'Chào em! Mình cùng làm bài khởi động nhé. Em chọn một chủ đề. Không sao nếu có câu em chưa làm được, thầy cô sẽ dựa vào bài này để chọn bài học vừa sức cho em.';

export function ChonChuDe({ baiCu, onBatDau, onLamTiep }: { baiCu: BaiDaLuu | null; onBatDau: (chuDe: string) => void; onLamTiep: () => void }) {
  const tk = baiCu ? tongKet(baiCu.tt, DO_THI) : null;
  const conHoi = !!baiCu && (!!cauTiepTheo(baiCu.tt, DO_THI) || !!tk?.hetLuotPhienNay);
  const chon = (cd: string) => { unlockAudio(); onBatDau(cd); };

  return (
    <div className="ht-trang">
      <div className="ht-chao">
        <div>
          <h1 className="k-hero">Bài khởi động</h1>
          <p className="k-muted ht-chao__loi">{LOI_CHAO}</p>
        </div>
        <SpeakButton text={LOI_CHAO} label="Nghe lời chào" />
      </div>

      {baiCu && tk && (
        <Card className="ht-baicu" color="var(--k-sun)">
          <p className="ht-baicu__ten">{tenChuDe(baiCu.chuDe)}</p>
          <p className="k-small k-muted">
            {conHoi ? `Em đã làm ${tk.soCauDaHoi} câu, còn dở dang.` : `Em đã làm xong (${tk.soCauDaHoi} câu).`}
          </p>
          <Button variant={conHoi ? 'primary' : 'secondary'} size="lg" onClick={() => { unlockAudio(); onLamTiep(); }}>
            {conHoi ? 'Làm tiếp' : 'Xem lại kết quả'}
          </Button>
        </Card>
      )}

      <h2 className="k-title ht-tieude">{baiCu ? 'Hoặc chọn chủ đề mới' : 'Em chọn chủ đề'}</h2>
      <div className="ht-luoi">
        {CHU_DE.map((cd, i) => (
          <Card key={cd.ma} interactive color={MAU[i]} onClick={() => chon(cd.ma)} className="ht-chude" aria-label={`Làm bài khởi động chủ đề ${cd.ten}`}>
            <span className="ht-chude__ten">{cd.ten}</span>
          </Card>
        ))}
      </div>
      <Button variant="secondary" size="lg" block onClick={() => chon(TAT_CA)}>
        Làm cả 4 chủ đề
      </Button>
      <p className="k-small k-muted ht-chu-y">
        Mỗi lần làm nhiều nhất 15 câu. Chưa xong thì lần sau làm tiếp.{baiCu ? ' Chọn chủ đề mới thì bài cũ trên máy này được thay.' : ''}
      </p>
    </div>
  );
}
