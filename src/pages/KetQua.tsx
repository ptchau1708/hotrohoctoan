import { Button, Card, SpeakButton } from '../ui';
import { tongKet } from '../../engine/chan-doan-nguoc.ts';
import { CAU, DO_THI, moTaMa, tenChuDe, tenKiNang, type BaiDaLuu } from '../lib/sang-loc-thu';

const KN = ({ ma }: { ma: string }) => (
  <>
    {tenKiNang(ma)} <code className="ht-ma">{ma}</code>
  </>
);

export function KetQua({ bai, onLamTiep, onVe }: { bai: BaiDaLuu; onLamTiep: () => void; onVe: () => void }) {
  const tk = tongKet(bai.tt, DO_THI);
  const loi = tk.hetLuotPhienNay
    ? `Hôm nay em đã làm ${bai.tt.cauPhienNay} câu, giỏi lắm! Phần còn lại mình làm tiếp vào lần sau nhé.`
    : 'Em đã làm xong bài khởi động! Cảm ơn em. Thầy cô sẽ xem và chọn bài học vừa sức cho em.';
  const ketQuaCau = new Map(bai.tt.traLoi.map((t) => [t.cau, t]));

  return (
    <div className="ht-trang">
      <Card className="ht-xong" color="var(--k-ok)">
        <div className="ht-cau__dau">
          <h1 className="k-title">{tk.hetLuotPhienNay ? 'Tạm nghỉ nhé!' : 'Xong rồi!'}</h1>
          <SpeakButton text={loi} label="Nghe" />
        </div>
        <p>{loi}</p>
        <div className="ht-hang-nut">
          <Button variant="secondary" onClick={onVe}>Về trang đầu</Button>
          {tk.hetLuotPhienNay && <Button size="lg" onClick={onLamTiep}>Làm tiếp ngay</Button>}
        </div>
      </Card>

      <details className="ht-gv">
        <summary>Dành cho thầy/cô: kết quả chẩn đoán</summary>
        <div className="ht-gv__than">
          <p className="k-small k-muted">
            {tenChuDe(bai.chuDe)} · {tk.soCauDaHoi} câu · {tk.xong ? 'đã chẩn đoán xong' : `còn ${tk.conPhaiHoi.length} kĩ năng phải hỏi ở phiên sau`}
          </p>

          <h3>Lỗ hổng gốc ({tk.loHongGoc.length})</h3>
          {tk.loHongGoc.length === 0 ? <p className="k-muted">Chưa thấy lỗ hổng gốc.</p> : (
            <ul className="ht-ds">
              {tk.loHongGoc.map((l) => (
                <li key={l.kiNang}>
                  <strong><KN ma={l.kiNang} /></strong>
                  {l.maSaiLam.length > 0 && <div className="k-small">Sai lầm: {l.maSaiLam.map(moTaMa).join(' · ')}</div>}
                  {l.tienQuyetChuaCoCau.length > 0 && (
                    <div className="k-small k-muted">Nên kiểm tra thêm (chưa có câu sàng lọc): {l.tienQuyetChuaCoCau.map((t) => tenKiNang(t)).join('; ')}</div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tk.chuaDatChuaRoGoc.length > 0 && (<>
            <h3>Chưa đạt, chưa rõ gốc</h3>
            <ul className="ht-ds">{tk.chuaDatChuaRoGoc.map((k) => <li key={k}><KN ma={k} /></li>)}</ul>
          </>)}

          {tk.nghiNgo.length > 0 && (<>
            <h3>Nghi ngờ (kĩ năng chưa có câu để hỏi)</h3>
            <ul className="ht-ds">{tk.nghiNgo.map((n) => <li key={n.kiNang}><KN ma={n.kiNang} /><div className="k-small">{n.maSaiLam.map(moTaMa).join(' · ')}</div></li>)}</ul>
          </>)}

          <h3>Đạt ({tk.dat.length})</h3>
          {tk.dat.length === 0 ? <p className="k-muted">Chưa có.</p> : <ul className="ht-ds">{tk.dat.map((k) => <li key={k}><KN ma={k} /></li>)}</ul>}

          <h3>Từng câu</h3>
          <div className="ht-bang-cuon">
            <table className="ht-bang">
              <thead><tr><th>Câu</th><th>Đề</th><th>Em trả lời</th><th>Kết quả</th></tr></thead>
              <tbody>
                {bai.nhatKy.map((n) => {
                  const t = ketQuaCau.get(n.cau);
                  return (
                    <tr key={n.cau}>
                      <td><code className="ht-ma">{n.cau}</code></td>
                      <td>{CAU.get(n.cau)?.deBai}</td>
                      <td>{n.traLoi}</td>
                      <td>{t?.dung ? 'Đúng' : 'Chưa đúng'}{t && t.ma.length > 0 && <div className="k-small"><code className="ht-ma">{t.ma.join(', ')}</code></div>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </div>
  );
}
