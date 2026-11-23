import type { ReactNode } from 'react';
import { TriangleAlert, WifiOff, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import { useOfflineReady } from '../state/useOfflineReady';
import './VendorCard.css';

/** The part of V6/V7 the vendor reads: Vietnamese only, white ground, rotates 180° when flipped. */
export function VendorCard({ flipped, children }: { flipped: boolean; children: ReactNode }) {
  return (
    <div data-testid="vendor-area" lang="vi" className={`vendor-card${flipped ? ' flipped' : ''}`}>
      {children}
    </div>
  );
}

export function VendorWarning({ title, body }: { title: string; body: string }) {
  return (
    <div className="vendor-card__warning">
      <TriangleAlert size={40} aria-hidden="true" />
      <div>
        <p className="vendor-card__warning-title">{title}</p>
        <p className="vendor-card__warning-body">{body}</p>
      </div>
    </div>
  );
}

/** Small English top bar of V6/V7: close, stall name, "Works offline". */
export function CardTopBar({ stallName, fallback }: { stallName?: string; fallback: string }) {
  const tr = useT();
  const navigate = useNavigate();
  const location = useLocation();
  const offlineReady = useOfflineReady();
  return (
    <header className="card-bar">
      <button type="button" className="card-bar__back" aria-label={tr('ui.close')} onClick={() => (location.key !== 'default' ? navigate(-1) : navigate(fallback, { replace: true }))}>
        <X size={24} aria-hidden="true" />
      </button>
      <span className="card-bar__name" lang="vi">{stallName ?? ''}</span>
      {offlineReady && <span className="card-bar__offline"><WifiOff size={16} aria-hidden="true" />{tr('card.offline')}</span>}
    </header>
  );
}
