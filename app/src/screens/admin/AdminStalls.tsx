import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { stallPhoto } from '../../domain/catalog';
import { displayStatus, isOpenCandidate, latestUpdate, statusLine } from '../../domain/status';
import { vnDate, vnEpochDay, vnTime } from '../../domain/time';
import { useAdmin, useAdminNow } from '../../state/admin';
import { ButtonLink } from '../../ui/ButtonLink';
import { DishArt } from '../../ui/DishArt';
import { Photo } from '../../ui/Photo';
import { STATUS_LOOK } from '../../ui/statusLook';
import { AdminShell } from './AdminShell';
import { useWide } from './useWide';

/** Data confirmed longer ago than this needs a check with the vendor. */
const STALE_DAYS = 30;
const FLAG = 'inline-block rounded-full bg-danger-tint px-2 text-xs leading-5 font-bold text-primary sun:border-2 sun:border-primary';

function Tile({ value, label, alert = false }: { value: number; label: string; alert?: boolean }) {
  return (
    <div data-tile className="outline-sun rounded-[1.5rem] bg-card p-3">
      <p className={`text-2xl leading-7 font-extrabold ${alert && value > 0 ? 'text-primary' : ''}`}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export default function AdminStalls() {
  const now = useAdminNow();
  const wide = useWide();
  const overview = useAdmin((s) => s.overview);
  const updates = overview?.latestUpdates ?? [];
  const dishes = overview?.dishes ?? [];
  const today = vnDate(now);
  const rows = [...(overview?.stalls ?? [])]
    .sort((a, b) => a.dataConfirmedOn.localeCompare(b.dataConfirmedOn) || a.number - b.number)
    .map((stall) => {
      const latest = latestUpdate(updates, stall.id);
      const status = displayStatus(stall, latest, now);
      return {
        stall, status,
        seen: statusLine('vi', status),
        // The vendor's last message, when it is from today.
        lastToday: latest && vnDate(new Date(latest.at)) === today ? vnTime(new Date(latest.at)) : null,
        days: vnEpochDay(now) - vnEpochDay(new Date(`${stall.dataConfirmedOn}T00:00:00+07:00`)),
        photo: stallPhoto(stall, dishes),
        editor: `/admin/stalls/${encodeURIComponent(stall.id)}`,
      };
    });
  const listed = rows.filter((r) => r.stall.listed);
  const pending = (overview?.corrections.filter((c) => c.status === 'pending').length ?? 0)
    + (overview?.bookings.filter((b) => b.status === 'pending').length ?? 0);

  const thumb = (r: (typeof rows)[number], size: string) => (
    <Photo photo={r.photo} alt="" size="thumb" fallback={<DishArt art={r.stall.art} />} className={`outline-sun shrink-0 rounded-lg ${size}`} />
  );
  const seen = (r: (typeof rows)[number]) => {
    const { Icon, filled } = STATUS_LOOK[r.status.state];
    return (
      <span className="inline-flex items-start gap-1.5">
        <Icon size={14} className="mt-[0.1875rem] shrink-0" aria-hidden="true" fill={filled ? 'currentColor' : 'none'} />{r.seen}
      </span>
    );
  };

  return (
    <AdminShell title="Quán"
      actions={<ButtonLink to="/admin/stalls/new" size="sm"><Plus size={18} aria-hidden="true" />Thêm quán</ButtonLink>}>
      <div className="grid grid-cols-2 gap-2 min-[900px]:grid-cols-4">
        <Tile value={listed.length} label="Quán đang hiển thị" />
        <Tile value={listed.filter((r) => isOpenCandidate(r.status.state)).length} label="Đang mở" />
        <Tile value={rows.filter((r) => r.days > STALE_DAYS).length} label="Cần kiểm tra dữ liệu" alert />
        <Tile value={pending} label="Việc chờ xử lý" alert />
      </div>

      {wide ? (
        <div className="outline-sun overflow-hidden rounded-[1.5rem] bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">Số</TableHead>
                <TableHead scope="col">Quán</TableHead>
                <TableHead scope="col">Khách đang thấy</TableHead>
                <TableHead scope="col">Tin nhắn cuối</TableHead>
                <TableHead scope="col">Xác nhận dữ liệu</TableHead>
                <TableHead scope="col"><span className="sr-only">Sửa</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.stall.id}>
                  <TableCell>{r.stall.number}</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-2.5 font-bold">
                      {thumb(r, 'size-9')}
                      <span>{r.stall.name}{!r.stall.listed && <span className="block text-xs font-medium text-muted-foreground">Đang ẩn với khách</span>}</span>
                    </span>
                  </TableCell>
                  <TableCell>{seen(r)}</TableCell>
                  <TableCell>{r.lastToday === null ? <span className="text-muted-foreground">Hôm nay chưa có</span> : `báo lúc ${r.lastToday}`}</TableCell>
                  <TableCell>{r.days} ngày trước{r.days > STALE_DAYS && <> <span className={FLAG}>Cần kiểm tra</span></>}</TableCell>
                  <TableCell className="text-right">
                    <Link to={r.editor} aria-label={`Sửa quán ${r.stall.name}`}
                      className="inline-flex min-h-11 items-center px-2 font-bold text-primary no-underline">Sửa</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <ul aria-label="Danh sách các quán" className="m-0 flex list-none flex-col gap-2 p-0">
          {rows.map((r) => (
            <li key={r.stall.id}>
              <Link to={r.editor} className="outline-sun flex gap-3 rounded-[1.5rem] bg-card p-3 text-foreground no-underline">
                {thumb(r, 'size-12')}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-[0.8125rem] leading-5">
                  <span className="flex flex-wrap items-center justify-between gap-x-2 text-[0.9375rem] font-bold">
                    <span>#{r.stall.number} {r.stall.name}</span>
                    {r.days > STALE_DAYS && <span className={FLAG}>Cần kiểm tra</span>}
                  </span>
                  {seen(r)}
                  <span className="text-muted-foreground">
                    Xác nhận {r.days} ngày trước · {r.lastToday === null ? 'hôm nay chưa có tin nhắn' : `báo lúc ${r.lastToday}`}
                    {!r.stall.listed && ' · đang ẩn với khách'}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminShell>
  );
}
