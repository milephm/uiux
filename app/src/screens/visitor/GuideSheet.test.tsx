import { readFileSync } from 'node:fs';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { fixtureDish as dishById } from '../../fixtures/lookup';
import { useOrder, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog();
});

const row = () => screen.getByRole('button', { name: 'How to eat at a stall' });
const dialog = () => screen.getByRole('dialog', { name: 'How to eat at a stall' });

async function openFromHome() {
  renderApp('/');
  await userEvent.click(row());
  return dialog();
}

describe('the guide sheet', () => {
  test('Home has a button, not a link, that opens the dialog with the steps and tip groups', async () => {
    renderApp('/');
    expect(screen.queryByRole('link', { name: 'How to eat at a stall' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(row());
    const d = dialog();
    const steps = within(within(d).getByRole('list', { name: 'At the stall' })).getAllByRole('listitem');
    expect(steps).toHaveLength(6);
    expect(steps[0]).toHaveTextContent('Find a free stool and sit down');
    expect(steps[2]).toHaveTextContent('"Ăn gì?" ("What will you eat?") is a normal, friendly question, not rudeness');
    expect(steps[3]).toHaveTextContent('Taste first');
    for (const name of ['Ordering', 'Eating', 'Paying', 'Being a good guest']) {
      expect(within(d).getByRole('heading', { name })).toBeInTheDocument();
    }
  });

  test('Close puts it away, Home is still there and focus returns to the row', async () => {
    const d = await openFromHome();
    await userEvent.click(within(d).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: 'Walking food tour' })).toBeInTheDocument();
    expect(row()).toHaveFocus();
  });

  test('Escape closes it and focus returns to the row', async () => {
    await openFromHome();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(row()).toHaveFocus();
  });

  test('a tap outside closes it', async () => {
    const d = await openFromHome();
    await userEvent.click(d.parentElement!);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: 'Walking food tour' })).toBeInTheDocument();
  });

  test('a tap inside does not close it', async () => {
    const d = await openFromHome();
    await userEvent.click(within(d).getByRole('heading', { name: 'Eating' }));
    expect(dialog()).toBeInTheDocument();
  });

  test('the sheet scrolls inside and its header with Close stays in view', async () => {
    const d = await openFromHome();
    const head = within(d).getByRole('button', { name: 'Close' }).parentElement!;
    // The content scrolls in its own box inside the dialog; a footer, when a sheet has one, stays below it.
    expect(head.parentElement!.className).toContain('overflow-y-auto');
    expect(d.contains(head.parentElement)).toBe(true);
    expect(head.className).toMatch(/\bsticky\b/);
    expect(head.className).toMatch(/\btop-0\b/);
    expect(head.className).toMatch(/\bbg-card\b/);
  });

  test('"Có" on the order card opens the same dialog and leaves the order alone', async () => {
    useOrder.getState().add(dishById('bun-cha')!);
    renderApp('/order/card');
    expect(screen.queryByRole('button', { name: 'How to eat at a stall' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(screen.queryByRole('link', { name: 'How to eat at a stall' })).toBeNull();
    const before = useOrder.getState().lines;
    await userEvent.click(row());
    expect(within(dialog()).getByRole('list', { name: 'At the stall' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('The vendor says: yes, we can make it')).toBeInTheDocument();
    expect(screen.getByText('Cô ơi, cho cháu:')).toBeInTheDocument();
    expect(useOrder.getState().lines).toEqual(before);
    expect(row()).toHaveFocus();
  });

  test('the sheet is outside the light order-card page, so it follows the normal mode', async () => {
    useOrder.getState().add(dishById('bun-cha')!);
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    await userEvent.click(row());
    expect(dialog().closest('.paper')).toBeNull();
  });

  test('/guide opens Home with the dialog open; closing leaves Home', async () => {
    renderApp('/guide');
    expect(dialog()).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Walking food tour' })).toBeInTheDocument();
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('link', { name: 'Walking food tour' })).toBeInTheDocument();
  });

  test('/guide before onboarding leads to the welcome screen with no sheet', () => {
    useSettings.getState().setOnboarded(false);
    renderApp('/guide');
    expect(screen.queryByRole('dialog', { name: 'How to eat at a stall' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Eat street food like you live here.' })).toBeInTheDocument();
  });

  test('quoted Vietnamese phrases in English text carry lang="vi"', async () => {
    const d = await openFromHome();
    const phrases = within(d).getAllByText('"Bao nhiêu tiền?"');
    expect(phrases.length).toBeGreaterThan(0);
    for (const p of phrases) expect(p).toHaveAttribute('lang', 'vi');
  });

  test('the content is Vietnamese when the language is Vietnamese', async () => {
    useSettings.getState().setLang('vi');
    renderApp('/');
    await userEvent.click(screen.getByRole('button', { name: 'Cách ăn ở quán vỉa hè' }));
    const d = screen.getByRole('dialog', { name: 'Cách ăn ở quán vỉa hè' });
    expect(within(d).queryByText('At the stall')).toBeNull();
    expect(within(d).getAllByRole('listitem').length).toBeGreaterThan(5);
    expect(d.querySelector('[lang="vi"]')).toBeNull();
    expect(within(d).getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
  });

  test('no link to /guide is left in the app', () => {
    const files = ['src/App.tsx', 'src/screens/visitor/Home.tsx', 'src/screens/visitor/VendorCardPage.tsx'];
    for (const f of files) expect(readFileSync(f, 'utf8')).not.toMatch(/to="\/guide"|href="\/guide"/);
  });
});
