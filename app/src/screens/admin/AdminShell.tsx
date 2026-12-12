import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, LogOut } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAdmin } from '../../state/admin';
import { cn } from '@/lib/utils';
import { useWide } from './useWide';

const badge = 'min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 font-bold text-primary-foreground';

/** The back-office pages: the number of stalls beside "Quán", and of what waits for a decision beside the two queues. */
function NavLinks({ wide }: { wide: boolean }) {
  const here = useLocation().pathname;
  const stalls = useAdmin((s) => s.overview?.stalls.length ?? 0);
  const corrections = useAdmin((s) => s.overview?.corrections.filter((c) => c.status === 'pending').length ?? 0);
  const bookings = useAdmin((s) => s.overview?.bookings.filter((b) => b.status === 'pending').length ?? 0);
  const registrations = useAdmin((s) => s.overview?.registrations.filter((r) => r.status === 'pending').length ?? 0);
  const at = (...bases: string[]) => bases.some((b) => here === b || here.startsWith(`${b}/`));
  const items: { to: string; label: string; active: boolean; waiting?: number }[] = [
    { to: '/admin', label: 'Tổng quan', active: here === '/admin' },
    { to: '/admin/stalls', label: 'Quán', active: at('/admin/stalls', '/admin/dishes'), waiting: stalls },
    { to: '/admin/corrections', label: 'Góp ý', active: at('/admin/corrections'), waiting: corrections },
    { to: '/admin/bookings', label: 'Tour', active: at('/admin/bookings', '/admin/tour'), waiting: bookings },
    { to: '/admin/tools', label: 'Cài đặt', active: at('/admin/tools', '/admin/registrations', '/admin/zalo', '/admin/log'), ...(registrations > 0 ? { waiting: registrations } : {}) },
  ];
  return (
    <nav aria-label="Hội" className={wide ? 'flex flex-col gap-0.5' : '-mx-4 flex gap-5 overflow-x-auto px-4 [scrollbar-width:none]'}>
      {items.map((i) => (
        <Link key={i.to} to={i.to} {...(i.active ? { 'aria-current': 'page' as const } : {})}
          {...(i.waiting === undefined ? {} : { 'aria-label': `${i.label} (${String(i.waiting)})` })}
          className={cn('flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold whitespace-nowrap text-muted-foreground no-underline',
            wide
              ? 'justify-between rounded-full px-4 hover:bg-band aria-[current=page]:bg-pop aria-[current=page]:font-extrabold aria-[current=page]:text-pop-foreground sun:aria-[current=page]:border-2 sun:aria-[current=page]:border-foreground'
              : 'aria-[current=page]:font-bold aria-[current=page]:text-primary aria-[current=page]:shadow-[inset_0_-3px_0_var(--primary)]')}>
          {i.label}
          {i.waiting !== undefined && i.waiting > 0 && <span className={badge} aria-hidden="true">{i.waiting}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Who is signed in, so a decision is never made under someone else's name by mistake. */
function WhoIsIn() {
  const username = useAdmin((s) => s.overview?.username);
  if (!username) return null;
  return <p className="px-3 text-sm text-muted-foreground">Đang đăng nhập: <strong className="text-foreground">{username}</strong></p>;
}

function SignOut({ wide }: { wide: boolean }) {
  const logout = useAdmin((s) => s.logout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await logout();
    } catch {
      setError('Chưa làm được. Thử lại sau.');
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" disabled={busy} onClick={() => { void signOut(); }}
        className={cn('inline-flex min-h-11 items-center gap-2 rounded-xl text-sm font-semibold text-muted-foreground disabled:opacity-50',
          wide ? 'px-3' : 'px-1')}>
        <LogOut size={18} aria-hidden="true" />Đăng xuất
      </button>
      {error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}
    </>
  );
}

/**
 * The frame around every signed-in back-office page (Vietnamese only).
 * On a wide screen: a fixed sidebar. On a phone: the title, then the pages as a row of tabs.
 * `actions` sit beside the title. `back`: a link back to the page this one was opened from.
 */
export function AdminShell({ title, eyebrow, actions, back, children }: {
  title: string; eyebrow?: string; actions?: ReactNode; back?: boolean; children: ReactNode;
}) {
  const wide = useWide();
  const navigate = useNavigate();
  const first = useLocation().key === 'default';
  const heading = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-1">
        {back && (
          <button type="button" aria-label="Quay lại" onClick={() => (first ? navigate('/admin/stalls') : navigate(-1))}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-band">
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="text-sm font-semibold text-muted-foreground">{eyebrow}</p>}
          <h1 className="text-[1.75rem] leading-tight font-black tracking-tight">{title}</h1>
        </div>
      </div>
      {actions}
    </div>
  );

  if (wide) {
    return (
      <div lang="vi" className="flex min-h-dvh bg-band">
        <aside data-testid="admin-sidebar"
          className="ink-panel sticky top-0 flex h-dvh w-60 shrink-0 flex-col gap-4 p-4 sun:border-r-2">
          <Link to="/admin" className="flex items-center gap-2.5 px-2 pt-2 pb-3 text-foreground no-underline">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-pop text-lg font-black text-pop-foreground" aria-hidden="true">S</span>
            <span>
              <span className="block text-lg leading-6 font-black tracking-tight">StreetBite</span>
              <span className="block text-xs text-muted-foreground">Hội ẩm thực phường</span>
            </span>
          </Link>
          <NavLinks wide />
          <div className="mt-auto flex flex-col gap-1"><WhoIsIn /><SignOut wide /></div>
        </aside>
        <main className="min-w-0 flex-1 px-8 py-7">
          <div className="mx-auto flex max-w-[68.75rem] flex-col gap-4">
            {heading}
            {children}
          </div>
        </main>
      </div>
    );
  }
  return (
    <div lang="vi" className="min-h-dvh bg-band">
      <header className="flex flex-col gap-1 border-b border-border bg-card px-4 pt-3 sun:border-b-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold text-muted-foreground">StreetBite · Hội ẩm thực phường</p>
          <SignOut wide={false} />
        </div>
        <div className="-mt-1 [&>p]:px-0">
          <WhoIsIn />
        </div>
        <NavLinks wide={false} />
      </header>
      <main className="flex flex-col gap-4 px-4 pt-4 pb-8">
        {heading}
        {children}
      </main>
    </div>
  );
}
