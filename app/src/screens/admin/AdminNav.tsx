import { NavLink } from 'react-router-dom';
import { useService } from '../../state/stores';
import './admin.css';

/** Sub-navigation shared by A1, A2 and A3, with the pending counts. */
export function AdminNav() {
  const corrections = useService((s) => s.corrections.filter((c) => c.status === 'pending').length);
  const bookings = useService((s) => s.bookings.filter((b) => b.status === 'pending').length);
  const items = [
    { to: '/admin', label: 'Quán', end: true },
    { to: '/admin/corrections', label: `Góp ý sửa (${corrections})`, end: false },
    { to: '/admin/bookings', label: `Đặt tour (${bookings})`, end: false },
  ];
  return (
    <nav className="adm-nav" aria-label="Hội">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className="adm-nav__link">{i.label}</NavLink>
      ))}
    </nav>
  );
}
