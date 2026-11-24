import { FIXTURES } from '../../fixtures';
import { displayStatus, latestUpdate, statusLine } from '../../domain/status';
import { vnDate, vnEpochDay, vnTime } from '../../domain/time';
import { useService } from '../../state/stores';
import { useNow } from '../../state/useNow';
import { ScreenHeader } from '../../ui/ScreenHeader';
import { AdminNav } from './AdminNav';
import './admin.css';

export default function AdminStalls() {
  const now = useNow();
  const updates = useService((s) => s.updates);
  const rows = [...FIXTURES.stalls].sort((a, b) => (
    a.dataConfirmedOn.localeCompare(b.dataConfirmedOn) || a.number - b.number
  ));
  const today = vnDate(now);

  return (
    <main className="screen adm" lang="vi">
      <ScreenHeader title="Hội – Tổng quan các quán" back backLabel="Quay lại" />
      <AdminNav />
      <div className="adm-table-wrap" role="region" aria-label="Danh sách các quán" tabIndex={0}>
        <table className="adm-table">
          <thead>
            <tr>
              <th scope="col">Số</th>
              <th scope="col">Quán</th>
              <th scope="col">Xác nhận lần cuối</th>
              <th scope="col">Trạng thái hiện tại</th>
              <th scope="col">Báo trạng thái hôm nay</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((stall) => {
              const latest = latestUpdate(updates, stall.id);
              const lastToday = latest && vnDate(new Date(latest.at)) === today ? vnTime(new Date(latest.at)) : '—';
              const days = vnEpochDay(now) - vnEpochDay(new Date(`${stall.dataConfirmedOn}T00:00:00+07:00`));
              return (
                <tr key={stall.id}>
                  <td>{stall.number}</td>
                  <td>{stall.name}</td>
                  <td>
                    {days} ngày trước
                    {days > 30 && <span className="adm-flag"> Cần kiểm tra</span>}
                  </td>
                  <td>{statusLine('vi', displayStatus(stall, latest, now))}</td>
                  <td>{lastToday}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
