import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';
import { vi } from 'vitest';
import { resetAllStores } from '../../state/reset';
import { useSettings } from '../../state/stores';
import { renderApp, seedCatalog, statusUpdate } from '../../test-utils';

vi.mock('../../ui/StallMap');

// Stall 5 usually sells 10:30 to 14:00 (Vietnam time is UTC+7).
const AT = (h: number, m = 0) => `2026-11-23T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00Z`;

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
});

const banner = () => screen.queryByTestId('not-open-banner');

describe('the banner on a stall that is not open', () => {
  test('sold out', () => {
    seedCatalog({ demoNow: AT(4), updates: [statusUpdate('s05', 'sold_out', AT(3, 30))] });
    renderApp('/stall/s05');
    const b = screen.getByRole('status', { name: 'Sold out today' });
    expect(b).toBe(banner());
    expect(within(b).getByText('The stall reported it at 10:30.')).toBeInTheDocument();
    expect(b).toHaveClass('bg-warn-tint', 'outline-sun');
  });

  test('closed today', () => {
    seedCatalog({ demoNow: AT(4), updates: [statusUpdate('s05', 'closed', AT(3, 30))] });
    renderApp('/stall/s05');
    expect(within(banner()!).getByText('Closed today')).toBeInTheDocument();
    expect(within(banner()!).getByText('The stall reported it at 10:30.')).toBeInTheDocument();
  });

  test('may be sold out', () => {
    seedCatalog({ demoNow: AT(8), updates: [statusUpdate('s05', 'open', AT(3, 30))] });
    renderApp('/stall/s05');
    expect(within(banner()!).getByText('May be sold out')).toBeInTheDocument();
    expect(within(banner()!).getByText('It is past the time this stall usually sells out.')).toBeInTheDocument();
  });

  test('not open yet shows the usual opening time', () => {
    seedCatalog({ demoNow: AT(1) });
    renderApp('/stall/s05');
    expect(within(banner()!).getByText('Not open yet')).toBeInTheDocument();
    expect(within(banner()!).getByText('Usually opens about 10:30.')).toBeInTheDocument();
  });

  test('not open now', () => {
    seedCatalog({ demoNow: AT(8) });
    renderApp('/stall/s05');
    expect(within(banner()!).getByText('Not open now')).toBeInTheDocument();
    expect(within(banner()!).getByText('Usually closed at this hour.')).toBeInTheDocument();
  });

  test('in Vietnamese', () => {
    useSettings.getState().setLang('vi');
    seedCatalog({ demoNow: AT(4), updates: [statusUpdate('s05', 'sold_out', AT(3, 30))] });
    renderApp('/stall/s05');
    expect(within(banner()!).getByText('Hôm nay đã hết hàng')).toBeInTheDocument();
    expect(within(banner()!).getByText('Quán báo lúc 10:30.')).toBeInTheDocument();
  });

  test('sits directly under the summary card, before the address, and the menu is still there', () => {
    seedCatalog({ demoNow: AT(8) });
    renderApp('/stall/s05');
    const summary = screen.getByTestId('stall-summary');
    expect(summary.nextElementSibling).toBe(banner());
    expect(screen.getByRole('heading', { name: 'Menu' })).toBeInTheDocument();
  });

  test('no banner when the stall is open or usually open', () => {
    seedCatalog({ demoNow: AT(4), updates: [statusUpdate('s05', 'open', AT(3, 30))] });
    const first = renderApp('/stall/s05');
    expect(banner()).toBeNull();
    first.unmount();
    seedCatalog({ demoNow: AT(4) });
    renderApp('/stall/s05');
    expect(banner()).toBeNull();
  });
});
