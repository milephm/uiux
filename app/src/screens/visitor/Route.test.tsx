import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Mock } from 'vitest';
import { FIXTURES } from '../../fixtures';
import { resetAllStores } from '../../state/reset';
import { useRoutes } from '../../state/routes';
import type { WalkRoute } from '../../state/routes';
import { useSettings } from '../../state/stores';
import { renderApp, seedCatalog, setOnline, stubFetch } from '../../test-utils';

vi.mock('../../ui/StallMap');

const ROUTING = 'https://routing.openstreetmap.de/routed-foot/route/v1/foot/';
const HERE = { latitude: 21.0332, longitude: 105.8492 }; // a few hundred metres from stall 5
const ENTRANCE = { lat: 21.0335, lng: 105.8497 }; // the entrance in the test snapshot
const S05 = FIXTURES.stalls.find((s) => s.id === 's05')!.geo;

const answer = {
  code: 'Ok',
  routes: [{
    distance: 612, duration: 450,
    geometry: { type: 'LineString', coordinates: [[105.8492, 21.0332], [105.8489, 21.0337], [105.8486, 21.0341]] },
  }],
};

let geo: { getCurrentPosition: Mock };
let fetchMock: Mock<typeof fetch>;

/** Answers the routing server with `body` (a string is sent as is); every other request fails like a dead network. */
function routingAnswers(body: unknown): void {
  fetchMock.mockImplementation((input) => String(input).startsWith(ROUTING)
    ? Promise.resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    : Promise.reject(new TypeError('No network in tests')));
}
const routingCalls = () => fetchMock.mock.calls.map(([input]) => String(input)).filter((u) => u.startsWith(ROUTING));
const allow = () => { geo.getCurrentPosition.mockImplementation((ok: PositionCallback) => { ok({ coords: HERE } as GeolocationPosition); }); };
const refuse = () => { geo.getCurrentPosition.mockImplementation((_ok: PositionCallback, fail: PositionErrorCallback) => { fail({ code: 1 } as GeolocationPositionError); }); };

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  geo = { getCurrentPosition: vi.fn() };
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: geo });
  fetchMock = stubFetch();
  routingAnswers(answer);
});

afterEach(() => { Reflect.deleteProperty(navigator, 'geolocation'); });

test('the stall page does not ask for location until "Show walking route" is tapped', async () => {
  renderApp('/stall/s05');
  expect(await screen.findByTestId('map')).toBeInTheDocument();
  expect(screen.getByText('Your location is sent to a routing service to draw the route. The route is kept on this phone.')).toBeInTheDocument();
  expect(geo.getCurrentPosition).not.toHaveBeenCalled();
  expect(routingCalls()).toEqual([]);
  allow();
  await userEvent.click(screen.getByRole('button', { name: 'Show walking route' }));
  expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(geo.getCurrentPosition.mock.calls[0]![2]).toEqual(expect.objectContaining({ timeout: 8000 }));
});

test('opening the map on Explore does not ask for location', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  expect(await screen.findByTestId('map')).toBeInTheDocument();
  expect(geo.getCurrentPosition).not.toHaveBeenCalled();
});

test('tapping it shows distance and minutes and stores the route', async () => {
  allow();
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
  expect(routingCalls()).toEqual([`${ROUTING}105.8492,21.0332;${String(S05.lng)},${String(S05.lat)}?overview=full&geometries=geojson`]);
  expect(screen.getByText('route points: 3')).toBeInTheDocument();
  expect(screen.queryByText(/^From Hoàn Kiếm Lake/)).toBeNull();
  expect(screen.queryByText(/^Route saved at/)).toBeNull();
  expect(useRoutes.getState().byStall['s05']).toMatchObject({
    stallId: 's05', fromKind: 'here', distanceM: 612, minutes: 8,
  });
  // Now that the visitor's place is known, the summary says how far the stall is.
  expect(screen.getByTestId('stall-summary')).toHaveTextContent('about 600 m');
  expect(screen.getByTestId('stall-summary')).toHaveTextContent('8 min walk');
  // The map names where the line starts.
  expect(screen.getByText('route starts: You are here')).toBeInTheDocument();
});

test('the result is in Vietnamese when the visitor reads Vietnamese', async () => {
  allow();
  useSettings.getState().setLang('vi');
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Xem đường đi bộ' }));
  expect(await screen.findByText('khoảng 600 m · đi bộ khoảng 8 phút')).toBeInTheDocument();
});

test('location refused: the route starts from the entrance and says so', async () => {
  refuse();
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText('From Hoàn Kiếm Lake, because your location is off or far away.')).toBeInTheDocument();
  expect(screen.getByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
  expect(routingCalls()[0]).toContain(`/foot/${String(ENTRANCE.lng)},${String(ENTRANCE.lat)};`);
  // A route from the entrance is not the visitor's distance: the summary shows none.
  expect(screen.getByTestId('stall-summary')).not.toHaveTextContent(/min walk/);
  expect(screen.getByText('route starts: Start: Hoàn Kiếm Lake')).toBeInTheDocument();
  expect(useRoutes.getState().byStall['s05']).toMatchObject({ fromKind: 'entrance' });
  expect(localStorage.getItem('streetbite.v2.routes')).not.toContain('"from"');
});

test('a phone with no location service starts from the entrance too', async () => {
  Reflect.deleteProperty(navigator, 'geolocation');
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText('From Hoàn Kiếm Lake, because your location is off or far away.')).toBeInTheDocument();
});

test('routing server down or timing out: the straight-line fallback shows and nothing is stored', async () => {
  allow();
  fetchMock.mockRejectedValue(new TypeError('x'));
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText(/^Straight line: about \d+ m\. The street route needs a connection\.$/)).toBeInTheDocument();
  expect(screen.queryByText(/min on foot/)).toBeNull();
  expect(useRoutes.getState().byStall).toEqual({});
  expect(localStorage.getItem('streetbite.v2.routes') ?? '').not.toContain('s05');
});

test('a malformed routing answer is treated as down', async () => {
  allow();
  routingAnswers({ code: 'Ok', routes: [] });
  const first = renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText(/^Straight line: about \d+ m\./)).toBeInTheDocument();
  first.unmount();

  routingAnswers('not json');
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText(/^Straight line: about \d+ m\./)).toBeInTheDocument();
  expect(routingCalls()).toHaveLength(2);
  expect(useRoutes.getState().byStall).toEqual({});
});

test('offline, tapping it does not call the routing server and shows the straight line', async () => {
  allow();
  setOnline(false);
  renderApp('/stall/s05');
  await userEvent.click(await screen.findByRole('button', { name: 'Show walking route' }));
  expect(await screen.findByText(/^Straight line: about \d+ m\./)).toBeInTheDocument();
  expect(routingCalls()).toEqual([]);
});

test('offline with a saved route: the saved route shows with its time', async () => {
  const saved: WalkRoute = {
    stallId: 's05', fromKind: 'entrance', distanceM: 1240, minutes: 17,
    line: [[21.0335, 105.8497], [21.0341, 105.8486]], fetchedAt: Date.parse('2026-11-23T03:42:00Z'),
  };
  useRoutes.getState().save(saved);
  setOnline(false);
  renderApp('/stall/s05');
  expect(await screen.findByText('Route saved at 10:42')).toBeInTheDocument();
  expect(screen.getByText('about 1.2 km · about 17 min on foot')).toBeInTheDocument();
  expect(screen.getByText('From Hoàn Kiếm Lake, because your location is off or far away.')).toBeInTheDocument();
  expect(screen.getByText('route points: 2')).toBeInTheDocument();
  expect(screen.getByText('The street map needs a connection. Pins and distances still work.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Show walking route' }));
  expect(screen.getByText('Route saved at 10:42')).toBeInTheDocument();
  expect(geo.getCurrentPosition).not.toHaveBeenCalled();
  expect(routingCalls()).toEqual([]);
});

test('the stall page map shows just that stall', async () => {
  renderApp('/stall/s05');
  const map = await screen.findByTestId('map');
  expect(within(map).getAllByRole('button')).toHaveLength(1);
  expect(within(map).getByRole('button', { name: /^Stall 5: Cơm chay Chị Mai, / })).toHaveAttribute('aria-pressed', 'true');
});

test('Explore → Map shows one pin per listed stall and selecting a pin shows its stall row', async () => {
  renderApp('/explore');
  await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
  const map = await screen.findByTestId('map');
  const pins = within(map).getAllByRole('button');
  expect(pins).toHaveLength(FIXTURES.stalls.filter((s) => s.listed).length);
  expect(screen.queryByRole('link', { name: /Cơm chay Chị Mai/ })).toBeNull();
  await userEvent.click(within(map).getByRole('button', { name: /^Stall 5: Cơm chay Chị Mai, / }));
  expect(screen.getByRole('link', { name: /Cơm chay Chị Mai/ })).toHaveAttribute('href', '/stall/s05');
  expect(within(map).getByRole('button', { name: /^Stall 5: / })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText('The street map needs a connection. Pins and distances still work.')).toBeNull();
  act(() => { setOnline(false); });
  expect(screen.getByText('The street map needs a connection. Pins and distances still work.')).toBeInTheDocument();
});

// --- the route appears by itself only when location is already allowed ---

type PermState = 'granted' | 'prompt' | 'denied';
const stubPermissions = (query: Mock) => { Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query } }); };
const permissionIs = (state: PermState) => {
  const query = vi.fn().mockResolvedValue({ state });
  stubPermissions(query);
  return query;
};
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 20)); });

describe('automatic route', () => {
  afterEach(() => { Reflect.deleteProperty(navigator, 'permissions'); });

  test('location already allowed: the route and its distance appear without a tap, asked once', async () => {
    const query = permissionIs('granted');
    allow();
    renderApp('/stall/s05');
    expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
    expect(query).toHaveBeenCalledWith({ name: 'geolocation' });
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(routingCalls()).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Show walking route' })).toBeInTheDocument();
    expect(screen.getByText('Your location is sent to a routing service to draw the route. The route is kept on this phone.')).toBeInTheDocument();
  });

  test('tapping the button while the automatic route is loading does not fetch twice', async () => {
    permissionIs('granted');
    allow();
    let release: (r: Response) => void = () => undefined;
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => { release = resolve; }));
    renderApp('/stall/s05');
    const button = await screen.findByRole('button', { name: 'Show walking route' });
    await vi.waitFor(() => { expect(routingCalls()).toHaveLength(1); });
    await userEvent.click(button);
    await act(async () => { release(new Response(JSON.stringify(answer), { status: 200 })); });
    expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(routingCalls()).toHaveLength(1);
  });

  test.each<PermState>(['prompt', 'denied'])('permission %s: nothing is asked until the button is tapped', async (state) => {
    permissionIs(state);
    allow();
    renderApp('/stall/s05');
    await screen.findByRole('button', { name: 'Show walking route' });
    await settle();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(routingCalls()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Show walking route' }));
    expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
    expect(routingCalls()).toHaveLength(1);
  });

  test('no Permissions API: nothing is asked until the button is tapped', async () => {
    Reflect.deleteProperty(navigator, 'permissions');
    allow();
    renderApp('/stall/s05');
    await screen.findByRole('button', { name: 'Show walking route' });
    await settle();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(routingCalls()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Show walking route' }));
    expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
  });

  test('a query that rejects: nothing is asked until the button is tapped', async () => {
    stubPermissions(vi.fn().mockRejectedValue(new TypeError('unsupported')));
    allow();
    renderApp('/stall/s05');
    await screen.findByRole('button', { name: 'Show walking route' });
    await settle();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(routingCalls()).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Show walking route' }));
    expect(await screen.findByText('about 600 m · about 8 min on foot')).toBeInTheDocument();
  });

  test('a query that throws at once: same', async () => {
    stubPermissions(vi.fn(() => { throw new TypeError('unsupported'); }));
    renderApp('/stall/s05');
    await screen.findByRole('button', { name: 'Show walking route' });
    await settle();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
  });

  test('offline with a saved route: the saved route shows and nothing is fetched', async () => {
    const query = permissionIs('granted');
    allow();
    useRoutes.getState().save({
      stallId: 's05', fromKind: 'entrance', distanceM: 1240, minutes: 17,
      line: [[21.0335, 105.8497], [21.0341, 105.8486]], fetchedAt: Date.parse('2026-11-23T03:42:00Z'),
    });
    setOnline(false);
    renderApp('/stall/s05');
    expect(await screen.findByText('Route saved at 10:42')).toBeInTheDocument();
    await settle();
    expect(query).not.toHaveBeenCalled();
    expect(geo.getCurrentPosition).not.toHaveBeenCalled();
    expect(routingCalls()).toEqual([]);
  });
});
