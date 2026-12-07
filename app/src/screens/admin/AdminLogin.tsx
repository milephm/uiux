import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiFailure } from '../../api/client';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import { ScreenHeader } from '../../ui/ScreenHeader';

const GENERIC_ERROR = 'Chưa làm được. Thử lại sau.';

/** Where to go after signing in: the back-office page that sent the user here, else the overview. */
function nextPath(state: unknown): string {
  const from = typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string' ? state.from : '';
  return /^\/admin(?:[/?]|$)/.test(from) && !from.startsWith('/admin/login') ? from : '/admin';
}

export default function AdminLogin() {
  const status = useAdmin((s) => s.status);
  const notice = useAdmin((s) => s.notice);
  const login = useAdmin((s) => s.login);
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const next = nextPath(location.state);

  if (status === 'in') return <Navigate to={next} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof ApiFailure && err.code !== 'network' ? err.message : GENERIC_ERROR);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  const message = error ?? notice;
  return (
    <main lang="vi" className="grid min-h-dvh place-items-center bg-band p-4">
      <div className="outline-sun flex w-full max-w-[26rem] flex-col gap-4 rounded-[1.5rem] bg-card p-5 shadow-float">
      <p className="text-xs font-semibold text-muted-foreground">StreetBite · Hội ẩm thực phường</p>
      <ScreenHeader title="Hội – Đăng nhập" />
      <form className="flex w-full max-w-[26rem] flex-col gap-4" onSubmit={(e) => { void submit(e); }}>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor="admin-user">Tên đăng nhập</label>
          <input id="admin-user" className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1 text-sm font-semibold">
          <label htmlFor="admin-password">Mật khẩu</label>
          <input id="admin-password" className="outline-sun min-h-11 min-w-0 flex-1 rounded-xl border border-input bg-card px-3 text-base font-normal text-foreground aria-invalid:border-2 aria-invalid:border-primary" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {message && <p role="alert" className="text-sm font-bold text-primary">{message}</p>}
        <Button type="submit" disabled={busy || username.trim() === '' || password === ''}>Đăng nhập</Button>
      </form>
      </div>
    </main>
  );
}
