import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAdmin } from '../../state/admin';
import { Button } from '../../ui/Button';
import './admin.css';

/** Sub-navigation shared by the back-office pages, with the pending counts and "Đăng xuất". */
export function AdminNav() {
  const corrections = useAdmin((s) => s.overview?.corrections.filter((c) => c.status === 'pending').length ?? 0);
  const bookings = useAdmin((s) => s.overview?.bookings.filter((b) => b.status === 'pending').length ?? 0);
  const logout = useAdmin((s) => s.logout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = [
    { to: '/admin', label: 'Quán', end: true },
    { to: '/admin/corrections', label: `Góp ý sửa (${corrections})`, end: false },
    { to: '/admin/bookings', label: `Đặt tour (${bookings})`, end: false },
    { to: '/admin/zalo', label: 'Zalo (giả lập)', end: false },
    { to: '/admin/tools', label: 'Công cụ', end: false },
  ];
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
      <nav className="adm-nav" aria-label="Hội">
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className="adm-nav__link">{i.label}</NavLink>
        ))}
        <Button variant="secondary" className="adm-nav__logout" disabled={busy} onClick={() => { void signOut(); }}>Đăng xuất</Button>
      </nav>
      {error && <p role="alert" className="adm-error">{error}</p>}
    </>
  );
}
