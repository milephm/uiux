import { useState } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fixtureDish as dishById } from '../fixtures/lookup';
import { fixtureStall as stallById } from '../fixtures/lookup';
import { PRESETS } from '../domain/substances';
import { useOrder, useProfile, useSettings } from '../state/stores';
import { FIXTURES } from '../fixtures';
import { StallGroups } from './StallGroups';
import { MenuRow } from './MenuRow';
import { DishTile } from './DishTile';
import { resetAllStores } from '../state/reset';
import { seedCatalog, statusUpdate } from '../test-utils';
import { FitBadge } from './FitBadge';
import { StatusLine } from './StatusLine';
import { BusyChart } from './BusyChart';
import { ConfirmBadge } from './ConfirmBadge';
import { DishCard } from './DishCard';
import { DishArt } from './DishArt';
import { Photo } from './Photo';
import type { Photo as PhotoData } from '../domain/types';
import { FIXTURE_STALLS as STALLS } from '../fixtures/stalls';
import { FIXTURE_DISHES as DISHES } from '../fixtures/dishes';
import { StallRow } from './StallRow';
import { Chip } from './Chip';
import { Stepper } from './Stepper';
import { Sheet } from './Sheet';
import { Button } from './Button';
import { ButtonLink } from './ButtonLink';
import { ScreenHeader } from './ScreenHeader';

const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);
beforeEach(() => {
  localStorage.clear(); resetAllStores();
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' }); // 08:00 Vietnam
});

test('fit badge is hidden without a profile', () => {
  const { container } = wrap(<FitBadge dish={dishById('pho-bo')!} />);
  expect(container).toBeEmptyDOMElement();
});

test('fit badge words the label and the reason', () => {
  useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [] });
  wrap(<><FitBadge dish={dishById('pho-bo')!} showReason /><FitBadge dish={dishById('xoi-xeo')!} showReason /></>);
  expect(screen.getByText('Not for you')).toBeInTheDocument();
  expect(screen.getByText('Contains meat, bone broth, fish sauce')).toBeInTheDocument();
  expect(screen.getByText('Ask first')).toBeInTheDocument();
  expect(screen.getByText('Not confirmed by the vendor yet')).toBeInTheDocument();
});

test('something typed in under "Other" keeps "Fits you" and adds what to ask about', () => {
  useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [], otherAvoid: ['cilantro'] });
  wrap(<FitBadge dish={dishById('com-chay')!} showReason />);
  expect(screen.getByText('Fits you')).toBeInTheDocument();
  expect(screen.getByText('Ask about cilantro: we cannot check for it')).toBeInTheDocument();
});

test('status line follows the catalog and the demo clock', async () => {
  wrap(<StatusLine stall={stallById('s01')!} />);
  expect(screen.getByText('Usually open · until sold out')).toBeInTheDocument();
  act(() => { seedCatalog({ demoNow: '2026-11-23T01:00:00Z', updates: [statusUpdate('s01', 'sold_out', '2026-11-23T00:40:00Z')] }); });
  expect(await screen.findByText('Sold out · 07:40')).toBeInTheDocument();
});

test('busy chart has a title and names the quietest hour', () => {
  wrap(<BusyChart stall={stallById('s01')!} />);
  expect(screen.getByText('Busy hours today')).toBeInTheDocument();
  expect(screen.getByText(/^Quietest \d\d:00$/)).toBeInTheDocument();
});

test('busy chart marks each recorded busy hour as busiest, also when the hours are not next to each other', () => {
  const { container } = wrap(<BusyChart stall={stallById('s11')!} />);
  const busiest = [...container.querySelectorAll('[data-level="3"]')];
  expect(busiest).toHaveLength(stallById('s11')!.busyHours.length);
  expect(container.querySelectorAll('[data-level="1"]').length).toBeGreaterThan(0);
});

test('confirmation badge', () => {
  wrap(<><ConfirmBadge dish={dishById('pho-bo')!} /><ConfirmBadge dish={dishById('xoi-xeo')!} /></>);
  expect(screen.getByText('Confirmed by vendor · verified by association')).toBeInTheDocument();
  expect(screen.queryByText(/12 Nov 2026/)).toBeNull();
  expect(screen.getByText('Not confirmed yet')).toBeInTheDocument();
});

test('a confirmation older than 180 days shows its date and asks to check', () => {
  seedCatalog({ demoNow: '2027-05-11T01:00:00Z' }); // 180 days after 12 Nov 2026: still fresh
  const fresh = wrap(<ConfirmBadge dish={dishById('pho-bo')!} />);
  expect(screen.getByText('Confirmed by vendor · verified by association')).toBeInTheDocument();
  fresh.unmount();
  seedCatalog({ demoNow: '2027-05-12T01:00:00Z' }); // 181 days
  const old = wrap(<ConfirmBadge dish={dishById('pho-bo')!} />);
  expect(screen.getByText('Last confirmed 12 Nov 2026 · may have changed, ask the vendor')).toBeInTheDocument();
  old.unmount();
  useSettings.getState().setLang('vi');
  wrap(<ConfirmBadge dish={dishById('pho-bo')!} />);
  expect(screen.getByText('Xác nhận lần cuối 12/11/2026 · có thể đã thay đổi, hãy hỏi chủ quán')).toBeInTheDocument();
});

test('dish card is one link with name, description, price and stall', () => {
  wrap(<DishCard dish={dishById('pho-bo')!} />);
  const link = screen.getByRole('link');
  expect(link).toHaveAttribute('href', '/dish/pho-bo');
  expect(screen.getByText('Phở bò')).toHaveAttribute('lang', 'vi');
  expect(screen.getByText('45,000–55,000₫')).toBeInTheDocument();
  expect(screen.getByText('Phở Cô Hồng')).toBeInTheDocument();
});

test('stall row links to the stall and shows its status', () => {
  wrap(<StallRow stall={stallById('s01')!} />);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/stall/s01');
  expect(screen.getByText('Phở Cô Hồng')).toHaveAttribute('lang', 'vi');
  expect(screen.getByText('Usually open · until sold out')).toBeInTheDocument();
});

test('chip toggles with aria-pressed', () => {
  const onToggle = vi.fn();
  wrap(<Chip pressed onToggle={onToggle}>Open now</Chip>);
  const chip = screen.getByRole('button', { name: 'Open now' });
  expect(chip).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(chip);
  expect(onToggle).toHaveBeenCalledOnce();
});

test('stepper respects its bounds', () => {
  const onChange = vi.fn();
  wrap(<Stepper value={1} min={1} max={3} onChange={onChange} label="Quantity" />);
  expect(screen.getByRole('button', { name: 'Decrease Quantity' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));
  expect(onChange).toHaveBeenCalledWith(2);
});

test('sheet is a modal dialog that closes on Escape', () => {
  const onClose = vi.fn();
  const { rerender } = wrap(<Sheet open={false} onClose={onClose} title="Pick">body</Sheet>);
  expect(screen.queryByRole('dialog')).toBeNull();
  rerender(<MemoryRouter><Sheet open onClose={onClose} title="Pick">body</Sheet></MemoryRouter>);
  const dialog = screen.getByRole('dialog', { name: 'Pick' });
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(onClose).toHaveBeenCalled();
});

test.each(['primary', 'secondary', 'ok', 'danger-outline', 'ghost', 'link'] as const)('button variant %s is a button with its text', (variant) => {
  wrap(<Button variant={variant}>Hết món</Button>);
  const button = screen.getByRole('button', { name: 'Hết món' });
  expect(button).toHaveAttribute('type', 'button');
  expect(button).toHaveAttribute('data-variant', variant);
});

test('button link is a link that looks like a button', () => {
  wrap(<ButtonLink to="/explore" variant="secondary">Explore</ButtonLink>);
  const link = screen.getByRole('link', { name: 'Explore' });
  expect(link).toHaveAttribute('href', '/explore');
  expect(link).toHaveAttribute('data-variant', 'secondary');
});

test('stepper stops at its upper bound', () => {
  const onChange = vi.fn();
  wrap(<Stepper value={9} min={1} max={9} onChange={onChange} label="Quantity" />);
  expect(screen.getByRole('button', { name: 'Increase Quantity' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Decrease Quantity' }));
  expect(onChange).toHaveBeenCalledWith(8);
});

test.each([
  ['com-chay', 'fits', 'Fits you'],
  ['xoi-xeo', 'ask_first', 'Ask first'],
  ['pho-bo', 'not_for_you', 'Not for you'],
])('fit badge for %s pairs an icon with the words (%s)', (dishId, fit, words) => {
  useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [] });
  const { container } = wrap(<FitBadge dish={dishById(dishId)!} />);
  const pill = container.querySelector('[data-fit]')!;
  expect(pill).toHaveAttribute('data-fit', fit);
  expect(pill).toHaveTextContent(words);
  expect(pill.querySelector('[aria-hidden="true"]')).not.toBeNull();
});

test('fit badge on a photo is marked so it stays readable over the image', () => {
  useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [] });
  const { container } = wrap(<FitBadge dish={dishById('pho-bo')!} onPhoto />);
  expect(container.querySelector('[data-fit]')).toHaveAttribute('data-on-photo', 'true');
});

test('screen header over a photo keeps a named back button and renders its actions', () => {
  wrap(<ScreenHeader back overPhoto><button type="button">Save</button></ScreenHeader>);
  expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  expect(screen.queryByRole('heading')).toBeNull();
});

function SheetHarness() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Report</button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Report">
        <input aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} />
      </Sheet>
    </>
  );
}

test('sheet keeps focus in its input while the parent re-renders', () => {
  wrap(<SheetHarness />);
  fireEvent.click(screen.getByRole('button', { name: 'Report' }));
  const input = screen.getByLabelText('Note');
  input.focus();
  fireEvent.change(input, { target: { value: 'a' } });
  fireEvent.change(input, { target: { value: 'ab' } });
  expect(input).toHaveFocus();
});

test('sheet returns focus to the opener on close', () => {
  wrap(<SheetHarness />);
  const opener = screen.getByRole('button', { name: 'Report' });
  opener.focus();
  fireEvent.click(opener);
  expect(screen.getByRole('dialog')).toHaveFocus();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(opener).toHaveFocus();
});

test('sheet has a visible close button', () => {
  wrap(<SheetHarness />);
  fireEvent.click(screen.getByRole('button', { name: 'Report' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('F7: every dish is drawn with its stall art; bánh cuốn is a plate, not a mug', () => {
  const expected: Record<string, string> = {
    s01: 'bowl', s02: 'baguette', s03: 'bowl', s04: 'plate', s05: 'plate', s07: 'bowl', s11: 'glass', s15: 'bowl',
  };
  for (const stall of STALLS) {
    expect(stall.art).toBe(expected[stall.id]);
    for (const dish of DISHES.filter((d) => d.stallId === stall.id)) {
      const { container, unmount } = render(<DishArt dish={dish} />);
      expect(container.querySelector(`[data-art="${expected[stall.id]}"]`)).not.toBeNull();
      unmount();
    }
  }
});

test('C11: Tab wraps inside an open sheet, in both directions', async () => {
  const user = userEvent.setup();
  wrap(
    <Sheet open onClose={() => undefined} title="Trap">
      <button type="button">First</button>
      <button type="button">Last</button>
    </Sheet>,
  );
  const close = screen.getByRole('button', { name: 'Close' });
  const last = screen.getByRole('button', { name: 'Last' });
  last.focus();
  await user.tab();
  expect(close).toHaveFocus();
  await user.tab({ shift: true });
  expect(last).toHaveFocus();
  // From the dialog itself, Shift+Tab goes to the last control and Tab to the first.
  screen.getByRole('dialog').focus();
  await user.tab({ shift: true });
  expect(last).toHaveFocus();
  screen.getByRole('dialog').focus();
  await user.tab();
  expect(close).toHaveFocus();
});

describe('Photo', () => {
  const PHOTO: PhotoData = {
    src: '/photos/x-large.webp', thumb: '/photos/x-thumb.webp', width: 800, source: 'beFood', fetchedOn: '2026-11-24',
  };
  const fallback = <span data-testid="drawing" />;
  const imgs = (c: HTMLElement) => [...c.querySelectorAll('img')];

  test('without a photo it shows the fallback and no image', () => {
    const { container } = wrap(<Photo photo={undefined} alt="Phở bò" size="thumb" fallback={fallback} />);
    expect(screen.getByTestId('drawing')).toBeInTheDocument();
    expect(imgs(container)).toHaveLength(0);
  });

  test('thumb size loads the thumbnail and names it', () => {
    wrap(<Photo photo={PHOTO} alt="Phở bò" size="thumb" fallback={fallback} />);
    const img = screen.getByRole('img', { name: 'Phở bò' });
    expect(img).toHaveAttribute('src', '/photos/x-thumb.webp');
    expect(screen.queryByTestId('drawing')).toBeNull();
  });

  test('thumb size uses the large address when there is no thumbnail', () => {
    wrap(<Photo photo={{ ...PHOTO, thumb: undefined }} alt="Phở bò" size="thumb" fallback={fallback} />);
    expect(screen.getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/x-large.webp');
  });

  test('large size shows the thumbnail at once and the large image once it has loaded', () => {
    const { container } = wrap(<Photo photo={PHOTO} alt="Phở bò" size="large" fallback={fallback} />);
    expect(screen.getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/x-thumb.webp');
    const large = imgs(container).find((i) => i.getAttribute('src') === '/photos/x-large.webp')!;
    fireEvent.load(large);
    expect(screen.getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/x-large.webp');
    expect(imgs(container)).toHaveLength(1);
  });

  test('a large image that fails leaves the thumbnail; a thumbnail that fails too leaves the fallback', () => {
    const { container } = wrap(<Photo photo={PHOTO} alt="Phở bò" size="large" fallback={fallback} />);
    fireEvent.error(imgs(container).find((i) => i.getAttribute('src') === '/photos/x-large.webp')!);
    expect(imgs(container).map((i) => i.getAttribute('src'))).toEqual(['/photos/x-thumb.webp']);
    expect(screen.queryByTestId('drawing')).toBeNull();
    fireEvent.error(screen.getByRole('img', { name: 'Phở bò' }));
    expect(imgs(container)).toHaveLength(0);
    expect(screen.getByTestId('drawing')).toBeInTheDocument();
  });

  test('a thumbnail that fails in a list leaves the fallback', () => {
    const { container } = wrap(<Photo photo={PHOTO} alt="Phở bò" size="thumb" fallback={fallback} />);
    fireEvent.error(screen.getByRole('img', { name: 'Phở bò' }));
    expect(imgs(container)).toHaveLength(0);
    expect(screen.getByTestId('drawing')).toBeInTheDocument();
  });

  test('a new photo starts again after an earlier one failed', () => {
    const { rerender } = wrap(<Photo photo={PHOTO} alt="Phở bò" size="thumb" fallback={fallback} />);
    fireEvent.error(screen.getByRole('img', { name: 'Phở bò' }));
    const next = { ...PHOTO, src: '/photos/y-large.webp', thumb: '/photos/y-thumb.webp' };
    rerender(<MemoryRouter><Photo photo={next} alt="Phở bò" size="thumb" fallback={fallback} /></MemoryRouter>);
    expect(screen.getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/y-thumb.webp');
  });

  test('a logo is shown whole; a photo fills its box', () => {
    const { unmount } = wrap(<Photo photo={{ ...PHOTO, kind: 'logo' }} alt="Bami" size="thumb" fallback={fallback} />);
    expect(screen.getByRole('img', { name: 'Bami' })).toHaveAttribute('data-fit', 'contain');
    unmount();
    wrap(<Photo photo={PHOTO} alt="Bami" size="thumb" fallback={fallback} />);
    expect(screen.getByRole('img', { name: 'Bami' })).toHaveAttribute('data-fit', 'cover');
  });

  test('the credit names the source, only when asked for and only while a photo shows', () => {
    const { unmount, container } = wrap(<Photo photo={PHOTO} alt="Phở bò" size="large" fallback={fallback} credit />);
    expect(screen.getByText('Photo: beFood')).toBeInTheDocument();
    for (const img of imgs(container)) fireEvent.error(img);
    expect(screen.queryByText('Photo: beFood')).toBeNull();
    unmount();
    wrap(<Photo photo={PHOTO} alt="Phở bò" size="large" fallback={fallback} />);
    expect(screen.queryByText('Photo: beFood')).toBeNull();
  });

  test('the credit is worded in Vietnamese too', () => {
    useSettings.getState().setLang('vi');
    wrap(<Photo photo={PHOTO} alt="Phở bò" size="large" fallback={fallback} credit />);
    expect(screen.getByText('Ảnh: beFood')).toBeInTheDocument();
  });
});

test('a stall can be drawn from its art alone', () => {
  const { container } = render(<DishArt art="glass" />);
  expect(container.querySelector('[data-art="glass"]')).not.toBeNull();
});

describe('StallRow', () => {
  test('shows kind with the price range of its dishes, one status line, then number and place', () => {
    wrap(<StallRow stall={stallById('s01')!} />);
    const row = screen.getByRole('link');
    expect(row).toHaveAttribute('href', '/stall/s01');
    expect(within(row).getByText('Beef noodle soup · 40,000–55,000₫')).toBeInTheDocument();
    expect(within(row).getByText('Usually open · until sold out')).toBeInTheDocument();
    expect(within(row).getByText('#1 · Opposite the market gate')).toBeInTheDocument();
  });

  test('a stall with no dishes shows its kind alone and does not break', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: { stalls: FIXTURES.stalls, dishes: [] } });
    wrap(<StallRow stall={stallById('s01')!} />);
    expect(screen.getByText('Beef noodle soup')).toBeInTheDocument();
    expect(screen.queryByText(/k$/)).toBeNull();
  });

  test('shows a distance only when it is given one', () => {
    const { unmount } = wrap(<StallRow stall={stallById('s01')!} />);
    expect(screen.queryByText(/\d m\b/)).toBeNull();
    unmount();
    wrap(<StallRow stall={stallById('s01')!} distanceM={350} />);
    expect(screen.getByText(/^#1 · Opposite the market gate · .*350 m$/)).toBeInTheDocument();
  });

  test('uses the stall photo, then a dish photo, then the drawing', () => {
    const own = wrap(<StallRow stall={stallById('s01')!} />);
    expect(screen.getByRole('img', { name: 'Phở Cô Hồng' })).toHaveAttribute('src', '/photos/s01-thumb.webp');
    own.unmount();
    const viaDish = wrap(<StallRow stall={stallById('s07')!} />);
    expect(screen.getByRole('img', { name: 'Bún chả Cô Hằng' })).toHaveAttribute('src', '/photos/bun-cha-thumb.webp');
    viaDish.unmount();
    const { container } = wrap(<StallRow stall={stallById('s03')!} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-art="bowl"]')).not.toBeNull();
  });
});

describe('StallGroups', () => {
  // At 08:00: s01, s02 and s03 are usually open; s05 opens later; s15 is an afternoon stall.
  const order = ['s05', 's03', 's15', 's01', 's02'].map((id) => stallById(id)!);
  const names = (section: HTMLElement) => within(section).getAllByRole('link').map((a) => a.getAttribute('href'));

  test('two labelled groups with their counts, each in the order given', () => {
    wrap(<StallGroups stalls={order} />);
    const open = screen.getByRole('region', { name: 'Open now · 3' });
    const rest = screen.getByRole('region', { name: 'Not open now · 2' });
    expect(names(open)).toEqual(['/stall/s03', '/stall/s01', '/stall/s02']);
    expect(names(rest)).toEqual(['/stall/s05', '/stall/s15']);
  });

  test('a group with no stalls is not shown', () => {
    wrap(<StallGroups stalls={[stallById('s01')!]} />);
    expect(screen.getByRole('region', { name: 'Open now · 1' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Not open now/ })).toBeNull();
  });

  test('hideRest drops the second group', () => {
    wrap(<StallGroups stalls={order} hideRest />);
    expect(screen.queryByRole('region', { name: /Not open now/ })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  test('distances reach the rows', () => {
    wrap(<StallGroups stalls={[stallById('s01')!]} distances={{ s01: 150 }} />);
    expect(screen.getByText(/150 m$/)).toBeInTheDocument();
  });

  test('is worded in Vietnamese too', () => {
    useSettings.getState().setLang('vi');
    wrap(<StallGroups stalls={order} />);
    expect(screen.getByRole('region', { name: 'Đang mở · 3' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Chưa mở · 2' })).toBeInTheDocument();
  });
});

describe('MenuRow', () => {
  beforeEach(() => { useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: [] }); });

  test('links to the dish and shows name, description, price and fit', () => {
    wrap(<MenuRow dish={dishById('com-chay')!} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/dish/com-chay');
    expect(within(link).getByText('Cơm chay')).toHaveAttribute('lang', 'vi');
    expect(within(link).getByText('30,000–40,000₫')).toBeInTheDocument();
    expect(within(link).getByText('Fits you')).toBeInTheDocument();
  });

  test('the add button is beside the link, not inside it, and adds one without leaving the page', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/stall/s05']}>
        <Routes>
          <Route path="/stall/s05" element={<MenuRow dish={dishById('com-chay')!} />} />
          <Route path="*" element={<p>somewhere else</p>} />
        </Routes>
      </MemoryRouter>,
    );
    const add = screen.getByRole('button', { name: 'Add Cơm chay to order' });
    expect(screen.getByRole('link').contains(add)).toBe(false);
    await user.click(add);
    expect(useOrder.getState().lines).toEqual([{ dishId: 'com-chay', qty: 1, optionIds: [] }]);
    expect(screen.queryByText('somewhere else')).toBeNull();
  });

  test('a dish that is not for the visitor still has a +, which asks before adding', async () => {
    wrap(<MenuRow dish={dishById('pho-bo')!} />);
    expect(screen.getByText('Not for you')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Add Phở bò/ }));
    expect(useOrder.getState().lines).toHaveLength(0);
  });

  test('adding from a stall that reported sold out warns before it adds', async () => {
    const user = userEvent.setup();
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', updates: [statusUpdate('s03', 'sold_out', '2026-11-23T00:40:00Z')] });
    wrap(<MenuRow dish={dishById('xoi-xeo')!} />);
    await user.click(screen.getByRole('button', { name: 'Add Xôi xéo to order' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(useOrder.getState().lines).toEqual([]);
  });
});

describe('DishTile', () => {
  test('is one link with the photo, name, stall and price', () => {
    wrap(<DishTile dish={dishById('pho-bo')!} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/dish/pho-bo');
    expect(within(link).getByRole('img', { name: 'Phở bò' })).toHaveAttribute('src', '/photos/pho-bo-thumb.webp');
    expect(link).toHaveTextContent('Phở Cô Hồng · 45,000–55,000₫');
  });

  test('a dish without a photo shows the drawing', () => {
    const { container } = wrap(<DishTile dish={dishById('xoi-xeo')!} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-art]')).not.toBeNull();
  });
});
