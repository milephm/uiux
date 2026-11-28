import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import { resetAllStores } from '../state/reset';
import { SayButton } from './SayButton';

const play = vi.fn<() => Promise<void>>();
const pause = vi.fn();

beforeEach(() => {
  localStorage.clear(); resetAllStores();
  play.mockReset(); play.mockResolvedValue(undefined);
  pause.mockReset();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause);
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  vi.stubGlobal('fetch', vi.fn<typeof fetch>(() => Promise.resolve(new Response(new Blob(['a']), { status: 200 }))));
});

test('it has a name, asks the server for the phrase, plays it and stops on the second tap', async () => {
  render(<SayButton text="bún nem chả" name="bún nem chả" />);
  await userEvent.click(screen.getByRole('button', { name: 'Listen to bún nem chả' }));
  expect(fetch).toHaveBeenCalledWith('/api/say?q=b%C3%BAn%20nem%20ch%E1%BA%A3', expect.anything());
  await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
  const stop = await screen.findByRole('button', { name: 'Stop listening to bún nem chả' });
  expect(stop).toHaveAttribute('aria-pressed', 'true');
  await userEvent.click(stop);
  expect(pause).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Listen to bún nem chả' })).toBeEnabled();
});

test('when the server fails and the phone has a Vietnamese voice, the phone reads it', async () => {
  vi.mocked(fetch).mockRejectedValue(new TypeError('offline'));
  const speak = vi.fn();
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => [{ lang: 'vi-VN', name: 'Vi' }], speak, cancel: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(),
  });
  vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; constructor(t: string) { this.text = t; } });
  render(<SayButton text="phở bò" name="phở bò" />);
  await userEvent.click(screen.getByRole('button', { name: 'Listen to phở bò' }));
  await waitFor(() => expect(speak).toHaveBeenCalledTimes(1));
});

test('offline with no kept sound and no Vietnamese voice, the button is off and says why', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  render(<SayButton text="phở bò" name="phở bò" />);
  expect(screen.getByRole('button', { name: 'Listen to phở bò' })).toBeDisabled();
  expect(screen.getByText('Needs a connection')).toBeInTheDocument();
});

test('when nothing can play it says so', async () => {
  vi.mocked(fetch).mockRejectedValue(new TypeError('down'));
  render(<SayButton text="phở bò" name="phở bò" />);
  await userEvent.click(screen.getByRole('button', { name: 'Listen to phở bò' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Could not play the sound');
});
