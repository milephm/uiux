import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useOfflineMap } from '../state/offlineMap';
import { setOnline } from '../test-utils';
import { OfflineMap } from './OfflineMap';

const save = vi.fn(() => Promise.resolve());
const remove = vi.fn(() => Promise.resolve());
const cancel = vi.fn();

beforeEach(() => {
  vi.stubGlobal('caches', {}); // the card only checks that Cache Storage exists; refresh is replaced below
  setOnline(true);
  useOfflineMap.setState({ phase: 'idle', info: { bytes: 8_088_871, build: '20261127' }, loaded: 0, save, remove, cancel, refresh: () => Promise.resolve() });
});
afterEach(() => { vi.clearAllMocks(); });

test('the size is shown before anything is downloaded, and saving starts only on the button', async () => {
  render(<OfflineMap />);
  expect(screen.getByText('Map of Hà Nội · 8 MB')).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Save the map for offline' }));
  expect(save).toHaveBeenCalledTimes(1);
});

test('while saving it shows progress with a way to stop', async () => {
  useOfflineMap.setState({ phase: 'saving', loaded: 2_000_000 });
  render(<OfflineMap />);
  const bar = screen.getByRole('progressbar', { name: 'Saving the map' });
  expect(bar).toHaveAttribute('max', '8088871');
  expect(bar).toHaveAttribute('value', '2000000');
  expect(screen.getByText('Saving the map: 2 MB of 8 MB')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(cancel).toHaveBeenCalled();
});

test('once saved it says so and offers to remove the copy', async () => {
  useOfflineMap.setState({ phase: 'saved' });
  render(<OfflineMap />);
  expect(screen.getByText('Map saved on this phone. The street map works without a connection.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Remove the saved map' }));
  expect(remove).toHaveBeenCalled();
});

test('a failed save offers another try; offline the button waits for a connection', async () => {
  useOfflineMap.setState({ phase: 'failed' });
  render(<OfflineMap />);
  expect(screen.getByRole('alert')).toHaveTextContent('The map did not finish saving');
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(save).toHaveBeenCalled();
});

test('offline, saving is disabled and says why', () => {
  setOnline(false);
  render(<OfflineMap />);
  expect(screen.getByText('Connect to the internet to save the map.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save the map for offline' })).toBeDisabled();
});

test('the short form above the map stays out of the way once the map is saved', () => {
  useOfflineMap.setState({ phase: 'saved' });
  const { container } = render(<OfflineMap compact />);
  expect(container).toBeEmptyDOMElement();
});
