import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useGuideSheet } from '../../state/guideSheet';
import { useSettings } from '../../state/stores';

/** The old `/guide` address: Home with the guide sheet open. Before onboarding it leads to the welcome screen, with no sheet. */
export default function GuideRedirect() {
  const onboarded = useSettings((s) => s.onboarded);
  useEffect(() => { if (onboarded) useGuideSheet.getState().setOpen(true); }, [onboarded]);
  return <Navigate to={onboarded ? '/' : '/welcome'} replace />;
}
