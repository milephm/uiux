import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import type { Photo } from '../../domain/types';
import { PhotoFields } from './PhotoFields';

vi.mock('./resizePhoto', () => ({
  resizePhoto: () => Promise.resolve({
    thumb: { blob: new Blob(['t'], { type: 'image/webp' }), width: 240, height: 160 },
    large: { blob: new Blob(['l'], { type: 'image/webp' }), width: 800, height: 533 },
  }),
}));

afterEach(() => { vi.unstubAllGlobals(); });

function setup(onChange = vi.fn<(p: Photo | undefined) => void>()) {
  render(<PhotoFields value={undefined} onChange={onChange} errors={{}} allowLogo={false} today="2026-11-28" />);
  return onChange;
}
const png = () => new File(['x'], 'quan.png', { type: 'image/png' });

test('uploads both sizes, fills the photo fields and says to press Lưu', async () => {
  const fetchMock = vi.fn((url: string) => Promise.resolve(new Response(
    JSON.stringify({ id: 'x', url: url.includes('kind=thumb') ? '/api/photos/' + 'a'.repeat(32) : '/api/photos/' + 'b'.repeat(32) }),
    { status: 201, headers: { 'Content-Type': 'application/json' } })));
  vi.stubGlobal('fetch', fetchMock);
  const onChange = setup();
  await userEvent.setup().upload(screen.getByLabelText('Tải ảnh lên'), png());
  await waitFor(() => { expect(onChange).toHaveBeenCalled(); });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(onChange).toHaveBeenCalledWith({
    src: `/api/photos/${'b'.repeat(32)}`, thumb: `/api/photos/${'a'.repeat(32)}`, width: 800, source: 'Hội tải lên', fetchedOn: '2026-11-28',
  });
  expect(screen.getByRole('status')).toHaveTextContent('Bấm Lưu');
});

test('shows the server message and leaves the photo alone when the upload is refused', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(
    JSON.stringify({ error: { code: 'too_large', message: 'Ảnh quá lớn. Chọn ảnh nhỏ hơn.' } }),
    { status: 413, headers: { 'Content-Type': 'application/json' } }))));
  const onChange = setup();
  await userEvent.setup().upload(screen.getByLabelText('Tải ảnh lên'), png());
  expect(await screen.findByRole('alert')).toHaveTextContent('Ảnh quá lớn. Chọn ảnh nhỏ hơn.');
  expect(onChange).not.toHaveBeenCalled();
});

test('keeps typing an address', async () => {
  const onChange = setup();
  await userEvent.setup().type(screen.getByLabelText('Địa chỉ ảnh'), 'h');
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ src: 'h', fetchedOn: '2026-11-28' }));
});
