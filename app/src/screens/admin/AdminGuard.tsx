import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';

const EVERY_MS = 10_000;

/** Shows `children` only with an admin session and an overview; reads the overview now and every 10 s while visible. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const status = useAdmin((s) => s.status);
  const hasOverview = useAdmin((s) => s.overview !== null);
  const loadFailed = useAdmin((s) => s.loadFailed);
  const refresh = useAdmin((s) => s.refresh);
  const location = useLocation();

  useEffect(() => {
    void refresh();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, EVERY_MS);
    return () => { clearInterval(timer); };
  }, [refresh]);

  if (status === 'out') return <Navigate to="/admin/login" replace state={{ from: location.pathname + location.search }} />;
  if (hasOverview) return <>{children}</>;
  return (
    <main lang="vi" className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col items-start gap-4 p-4">
      {loadFailed ? (
        <>
          <p role="alert">Chưa tải được dữ liệu. Thử lại sau.</p>
          <Button variant="secondary" onClick={() => { void refresh(); }}>Thử lại</Button>
        </>
      ) : (
        <p role="status">Đang mở…</p>
      )}
    </main>
  );
}
