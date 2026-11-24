import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { useProfile, useSaved, useSettings } from '../../state/stores';
import { useCatalog } from '../../state/catalog';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog, snapshotResponse, stubFetch } from '../../test-utils';

beforeEach(() => { localStorage.clear(); resetAllStores(); seedCatalog(); });

test('first launch goes to the Safety Profile; skip does not ask again', async () => {
  renderApp('/');
  expect(screen.getByRole('heading', { name: 'Your Safety Profile' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
  expect(useSettings.getState().onboarded).toBe(true);
  expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: [] });
  expect(screen.queryByRole('heading', { name: 'Your Safety Profile' })).toBeNull();
});

test('vegetarian preset ticks bone broth and fish sauce, and fish sauce can be unticked', async () => {
  renderApp('/welcome');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(screen.getByRole('checkbox', { name: 'bone broth' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'fish sauce' })).toBeChecked();
  await userEvent.click(screen.getByRole('checkbox', { name: 'fish sauce' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'peanuts' }));
  expect(screen.getByText('CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)')).toBeInTheDocument(); // live preview
  await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
  expect(useProfile.getState().profile).toEqual({
    preset: 'vegetarian', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth'], allergies: ['peanut'],
  });
});

test('settings switch language, text size and sun mode on the document', async () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/settings');
  await userEvent.click(screen.getByRole('radio', { name: 'Tiếng Việt' }));
  expect(document.documentElement.lang).toBe('vi');
  await userEvent.click(screen.getByRole('radio', { name: 'Rất lớn' }));
  expect(document.documentElement.dataset.text).toBe('larger');
  await userEvent.click(screen.getByRole('switch', { name: 'Chế độ ngoài trời' }));
  expect(document.documentElement.dataset.sun).toBe('true');
});

test('the selected language radio shows a non-colour cue and Vietnamese text is marked lang="vi"', () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/settings');
  const en = screen.getByRole('radio', { name: 'English' }).closest('label')!;
  const vi = screen.getByRole('radio', { name: 'Tiếng Việt' }).closest('label')!;
  expect(within(en).getByTestId('selected-mark')).toHaveAttribute('aria-hidden', 'true');
  expect(within(vi).queryByTestId('selected-mark')).toBeNull();
  expect(screen.getByText('Tiếng Việt')).toHaveAttribute('lang', 'vi');
});

test('pressing an active preset again keeps hand-ticked items', async () => {
  renderApp('/welcome');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  const avoid = within(screen.getByRole('group', { name: 'I avoid' }));
  await userEvent.click(avoid.getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(avoid.getByRole('checkbox', { name: 'egg' })).toBeChecked();
  expect(avoid.getByRole('checkbox', { name: 'meat' })).not.toBeChecked();
});

test('edit mode with no history entry saves and goes home', async () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/welcome');
  expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
  expect(screen.queryByRole('heading', { name: 'Your Safety Profile' })).toBeNull();
});

test('Settings links to the vendor and association pages; no demo clock or simulator any more', () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/settings');
  expect(screen.getByRole('link', { name: 'For vendors' })).toHaveAttribute('href', '/vendor');
  expect(screen.getByRole('link', { name: 'For the association' })).toHaveAttribute('href', '/admin');
  expect(screen.queryByRole('link', { name: 'Vendor message simulator' })).toBeNull();
  expect(screen.queryByLabelText(/Demo clock/)).toBeNull();
});

test('clearing the phone clears the stores and the catalog, loads the catalog again and lands on the Safety Profile', async () => {
  const fetchMock = stubFetch();
  fetchMock.mockImplementation(async () => snapshotResponse());
  useCatalog.setState({ lastSyncAt: 1 });
  useSettings.getState().setOnboarded(true);
  useProfile.getState().setProfile({ avoid: ['pork'], allergies: [] });
  useSaved.getState().toggle('s01');
  renderApp('/settings');
  await userEvent.click(screen.getByRole('button', { name: "Clear this phone's data" }));
  await userEvent.click(screen.getByRole('button', { name: 'Yes, reset everything' }));
  expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: [] });
  expect(useSaved.getState().ids).toEqual([]);
  expect(await screen.findByRole('heading', { name: 'Your Safety Profile' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/snapshot', expect.objectContaining({ method: 'GET' }));
  const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
  expect(headers['If-None-Match']).toBeUndefined(); // the old ETag went with the old catalog
  expect(useCatalog.getState().lastSyncAt).toBeGreaterThan(1);
});

test('C14: a preset adds to what is already ticked', async () => {
  renderApp('/welcome');
  const avoid = within(screen.getByRole('group', { name: 'I avoid' }));
  await userEvent.click(avoid.getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(avoid.getByRole('checkbox', { name: 'egg' })).toBeChecked();
  expect(avoid.getByRole('checkbox', { name: 'meat' })).toBeChecked();
});

test('C14: editing has a Cancel button that leaves without saving; first launch has none', async () => {
  useSettings.getState().setOnboarded(true);
  useProfile.getState().setProfile({ avoid: ['pork'], allergies: [] });
  renderApp('/welcome');
  await userEvent.click(within(screen.getByRole('group', { name: 'I avoid' })).getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('heading', { name: 'Your Safety Profile' })).toBeNull();
  expect(useProfile.getState().profile).toEqual({ avoid: ['pork'], allergies: [] });
});

test('C14: no Cancel on first launch', () => {
  renderApp('/welcome');
  expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
});

test('C17: the preview diet line is the one the order card prints', async () => {
  renderApp('/welcome');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(screen.getByText('Cháu không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.')).toBeInTheDocument();
});

describe('pressing an active diet preset again (fix 2)', () => {
  const VEG = ['meat', 'pork', 'fish', 'shellfish', 'bone broth', 'fish sauce'];
  const VEGAN = [...VEG, 'egg', 'milk'];
  const avoidGroup = () => within(screen.getByRole('group', { name: 'I avoid' }));
  const allergyGroup = () => within(screen.getByRole('group', { name: 'Allergies' }));
  const ticked = () => avoidGroup().getAllByRole('checkbox').filter((c) => (c as HTMLInputElement).checked)
    .map((c) => c.closest('label')!.textContent);
  const preset = (name: string) => screen.getByRole('button', { name });

  test('(a) Vegetarian, egg by hand, Vegetarian again: egg stays, the six are unticked', async () => {
    renderApp('/welcome');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(avoidGroup().getByRole('checkbox', { name: 'egg' }));
    await userEvent.click(preset('Vegetarian'));
    expect(ticked()).toEqual(['egg']);
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
    expect(useProfile.getState().profile).toEqual({ avoid: ['egg'], allergies: [] });
  });

  test('(b) Vegetarian with peanuts under Allergies, Vegetarian again: peanuts stays', async () => {
    renderApp('/welcome');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(allergyGroup().getByRole('checkbox', { name: 'peanuts' }));
    await userEvent.click(preset('Vegetarian'));
    expect(allergyGroup().getByRole('checkbox', { name: 'peanuts' })).toBeChecked();
    expect(ticked()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
    expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: ['peanut'] });
  });

  test('(c) Vegan, Vegan again: all eight are unticked', async () => {
    renderApp('/welcome');
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual(VEGAN);
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual([]);
    expect(preset('Vegan')).toHaveAttribute('aria-pressed', 'false');
  });

  test('(d) Vegetarian then Vegan: the avoid list is the vegan list and the preset is vegan', async () => {
    renderApp('/welcome');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual(VEGAN);
    expect(preset('Vegan')).toHaveAttribute('aria-pressed', 'true');
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
    expect(useProfile.getState().profile).toEqual({
      preset: 'vegan', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy'], allergies: [],
    });
  });

  test('(e) ticking the six vegetarian items by hand does not set a preset', async () => {
    renderApp('/welcome');
    for (const name of VEG) await userEvent.click(avoidGroup().getByRole('checkbox', { name }));
    expect(ticked()).toEqual(VEG);
    for (const name of ['Vegetarian', 'Vegan', 'No pork']) expect(preset(name)).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save my profile' }));
    expect(useProfile.getState().profile.preset).toBeUndefined();
  });

  test('(f) opened from a saved Vegetarian profile, pressing Vegetarian again unticks its six and keeps the rest', async () => {
    useSettings.getState().setOnboarded(true);
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg'], allergies: ['peanut'] });
    renderApp('/welcome');
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(preset('Vegetarian'));
    expect(ticked()).toEqual(['egg']);
    expect(allergyGroup().getByRole('checkbox', { name: 'peanuts' })).toBeChecked();
  });
});
