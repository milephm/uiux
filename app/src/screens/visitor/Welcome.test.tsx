import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { useProfile, useSaved, useSettings } from '../../state/stores';
import { useCatalog } from '../../state/catalog';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog, snapshotResponse, stubFetch } from '../../test-utils';
import { DEMO } from '../../demo/places';

beforeEach(() => { localStorage.clear(); resetAllStores(); seedCatalog(); });

test('first launch goes to the welcome intro; skip does not ask again', async () => {
  renderApp('/');
  expect(screen.getByRole('heading', { name: 'Eat street food like you live here.' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }));
  expect(useSettings.getState().onboarded).toBe(true);
  expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: [] });
  expect(screen.queryByRole('heading', { name: 'Eat street food like you live here.' })).toBeNull();
});

test('vegetarian preset ticks bone broth and fish sauce, and fish sauce can be unticked', async () => {
  renderApp('/welcome/profile');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(screen.getByRole('checkbox', { name: 'bone broth' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'fish sauce' })).toBeChecked();
  await userEvent.click(screen.getByRole('checkbox', { name: 'fish sauce' }));
  await userEvent.click(screen.getByRole('checkbox', { name: 'peanuts' }));
  expect(screen.getByText('CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)')).toBeInTheDocument(); // live preview
  await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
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
  renderApp('/welcome/profile');
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  const avoid = within(screen.getByRole('group', { name: 'I avoid' }));
  await userEvent.click(avoid.getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(avoid.getByRole('checkbox', { name: 'egg' })).toBeChecked();
  expect(avoid.getByRole('checkbox', { name: 'meat' })).not.toBeChecked();
});

test('edit mode with no history entry saves and goes home', async () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/welcome/profile');
  expect(screen.queryByRole('button', { name: 'Skip for now' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
  expect(screen.queryByRole('heading', { name: 'What do you not eat?' })).toBeNull();
});

test('Settings links to the vendor and association pages; no demo clock or simulator any more', () => {
  useSettings.getState().setOnboarded(true);
  renderApp('/settings');
  expect(screen.getByRole('link', { name: 'For vendors' })).toHaveAttribute('href', '/vendor');
  expect(screen.getByRole('link', { name: 'For the association' })).toHaveAttribute('href', '/admin');
  expect(screen.queryByRole('link', { name: 'Vendor message simulator' })).toBeNull();
  expect(screen.queryByLabelText(/Demo clock/)).toBeNull();
});

test('clearing the phone clears the stores and the catalog, loads the catalog again and lands on the welcome intro', async () => {
  const fetchMock = stubFetch();
  fetchMock.mockImplementation(async () => snapshotResponse());
  useCatalog.setState({ lastSyncAt: 1 });
  useSettings.getState().setOnboarded(true);
  useProfile.getState().setProfile({ avoid: ['pork'], allergies: [] });
  useSaved.getState().toggle('s01');
  renderApp('/settings');
  await userEvent.click(screen.getByRole('button', { name: "Clear this phone's data" }));
  await userEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }));
  expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: [] });
  expect(useSaved.getState().ids).toEqual([]);
  expect(await screen.findByRole('heading', { name: 'Eat street food like you live here.' })).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledWith('/api/snapshot', expect.objectContaining({ method: 'GET' }));
  const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
  expect(headers['If-None-Match']).toBeUndefined(); // the old ETag went with the old catalog
  expect(useCatalog.getState().lastSyncAt).toBeGreaterThan(1);
});

test('C14: a preset adds to what is already ticked', async () => {
  renderApp('/welcome/profile');
  const avoid = within(screen.getByRole('group', { name: 'I avoid' }));
  await userEvent.click(avoid.getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
  expect(avoid.getByRole('checkbox', { name: 'egg' })).toBeChecked();
  expect(avoid.getByRole('checkbox', { name: 'meat' })).toBeChecked();
});

test('C14: editing has a Cancel button that leaves without saving; first launch has none', async () => {
  useSettings.getState().setOnboarded(true);
  useProfile.getState().setProfile({ avoid: ['pork'], allergies: [] });
  renderApp('/welcome/profile');
  await userEvent.click(within(screen.getByRole('group', { name: 'I avoid' })).getByRole('checkbox', { name: 'egg' }));
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('heading', { name: 'What do you not eat?' })).toBeNull();
  expect(useProfile.getState().profile).toEqual({ avoid: ['pork'], allergies: [] });
});

test('C14: no Cancel on first launch', () => {
  renderApp('/welcome/profile');
  expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
});

test('C17: the preview diet line is the one the order card prints', async () => {
  renderApp('/welcome/profile');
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
    renderApp('/welcome/profile');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(avoidGroup().getByRole('checkbox', { name: 'egg' }));
    await userEvent.click(preset('Vegetarian'));
    expect(ticked()).toEqual(['egg']);
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
    expect(useProfile.getState().profile).toEqual({ avoid: ['egg'], allergies: [] });
  });

  test('(b) Vegetarian with peanuts under Allergies, Vegetarian again: peanuts stays', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(allergyGroup().getByRole('checkbox', { name: 'peanuts' }));
    await userEvent.click(preset('Vegetarian'));
    expect(allergyGroup().getByRole('checkbox', { name: 'peanuts' })).toBeChecked();
    expect(ticked()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
    expect(useProfile.getState().profile).toEqual({ avoid: [], allergies: ['peanut'] });
  });

  test('(c) Vegan, Vegan again: all eight are unticked', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual(VEGAN);
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual([]);
    expect(preset('Vegan')).toHaveAttribute('aria-pressed', 'false');
  });

  test('(d) Vegetarian then Vegan: the avoid list is the vegan list and the preset is vegan', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(preset('Vegetarian'));
    await userEvent.click(preset('Vegan'));
    expect(ticked()).toEqual(VEGAN);
    expect(preset('Vegan')).toHaveAttribute('aria-pressed', 'true');
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
    expect(useProfile.getState().profile).toEqual({
      preset: 'vegan', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg', 'dairy'], allergies: [],
    });
  });

  test('(e) ticking the six vegetarian items by hand does not set a preset', async () => {
    renderApp('/welcome/profile');
    for (const name of VEG) await userEvent.click(avoidGroup().getByRole('checkbox', { name }));
    expect(ticked()).toEqual(VEG);
    for (const name of ['Vegetarian', 'Vegan']) expect(preset(name)).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
    expect(useProfile.getState().profile.preset).toBeUndefined();
  });

  test('(f) opened from a saved Vegetarian profile, pressing Vegetarian again unticks its six and keeps the rest', async () => {
    useSettings.getState().setOnboarded(true);
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat', 'pork', 'fish', 'shellfish', 'bone_broth', 'fish_sauce', 'egg'], allergies: ['peanut'] });
    renderApp('/welcome/profile');
    expect(preset('Vegetarian')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(preset('Vegetarian'));
    expect(ticked()).toEqual(['egg']);
    expect(allergyGroup().getByRole('checkbox', { name: 'peanuts' })).toBeChecked();
  });
});

describe('the intro (Figma: Welcome)', () => {
  test('it shows the promise, the stall count and two ways on, and no profile questions', () => {
    renderApp('/welcome');
    expect(screen.getByRole('heading', { name: 'Eat street food like you live here.' })).toBeInTheDocument();
    expect(screen.getByText('Hà Nội · 8 family stalls')).toBeInTheDocument();
    expect(screen.getByText(/Know what is in every bowl, what it costs, and how to order without a shared language\./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Let’s eat' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Skip for now' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
  test('the count is the number of listed stalls: 27 for the demo catalog', () => {
    seedCatalog({ data: DEMO });
    renderApp('/welcome');
    expect(screen.getByText('Hà Nội · 27 family stalls')).toBeInTheDocument();
  });
  test('Let’s eat opens the profile step', async () => {
    renderApp('/welcome');
    await userEvent.click(screen.getByRole('button', { name: 'Let’s eat' }));
    expect(screen.getByRole('heading', { name: 'What do you not eat?' })).toBeInTheDocument();
  });
  test('the EN / VI switch changes the headline to Vietnamese', async () => {
    renderApp('/welcome');
    await userEvent.click(screen.getByRole('button', { name: 'VI' }));
    expect(screen.getByRole('heading', { name: 'Ăn đường phố Hà Nội như người ở đây.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'VI' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('the profile step (Figma: Profile)', () => {
  test('it has the step line, the question, the three "I eat" tiles and both chip groups', () => {
    renderApp('/welcome/profile');
    expect(screen.getByText('One step · 30 seconds')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'What do you not eat?' })).toBeInTheDocument();
    expect(screen.getByText('We label every dish for you, and write it on your order card in Vietnamese.')).toBeInTheDocument();
    for (const name of ['Vegetarian', 'Vegan', 'Everything']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'No pork' })).toBeNull();
    expect(screen.getByRole('group', { name: 'I avoid' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Allergies' })).toBeInTheDocument();
    expect(screen.getByText('With a severe allergy, always confirm with the vendor. Saved only on this phone.')).toBeInTheDocument();
  });
  test('Everything is pressed with no preset; Vegetarian ticks its items; Everything then unticks them', async () => {
    renderApp('/welcome/profile');
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('checkbox', { name: 'fish sauce' })).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'Everything' }));
    expect(screen.getByRole('checkbox', { name: 'fish sauce' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Everything' })).toHaveAttribute('aria-pressed', 'true');
  });
  test('"Your order card will say" shows the allergy banner and the diet line the card prints', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'peanuts' }));
    expect(screen.getByRole('heading', { name: 'Your order card will say' })).toBeInTheDocument();
    expect(screen.getByText('CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)')).toBeInTheDocument();
    expect(screen.getByText(/^Cháu không ăn: thịt/)).toBeInTheDocument();
  });
  test('Save and find food stores the profile, ends onboarding and goes home', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(screen.getByRole('button', { name: 'Vegetarian' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save and find food' }));
    expect(useProfile.getState().profile.preset).toBe('vegetarian');
    expect(useSettings.getState().onboarded).toBe(true);
    expect(screen.queryByRole('heading', { name: 'What do you not eat?' })).toBeNull();
  });
  test('Back on a first launch returns to the intro', async () => {
    renderApp('/welcome/profile');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Eat street food like you live here.' })).toBeInTheDocument();
  });
});

describe('the intro count', () => {
  test('leaves out a stall that is not listed', () => {
    seedCatalog({ data: DEMO });
    // A snapshot that still carries an unlisted stall (a cached one, say).
    useCatalog.setState((c) => ({ snapshot: c.snapshot && { ...c.snapshot, stalls: c.snapshot.stalls.map((s, i) => (i === 0 ? { ...s, listed: false } : s)) } }));
    renderApp('/welcome');
    expect(screen.getByText('Hà Nội · 26 family stalls')).toBeInTheDocument();
  });
});
