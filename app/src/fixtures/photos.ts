import type { Photo } from '../domain/types';

/**
 * The fixture stalls and dishes that have a photo. The rest have none, so tests cover both paths.
 * The files are flat test images drawn by scripts/make-fixture-photos.ts (keep the two lists in step).
 * s07 has no photo of its own but its dish bun-cha has one, so its row falls back to the dish's.
 */
const WITH_PHOTO = ['s01', 's02', 's05', 'pho-bo', 'banh-mi-chay', 'com-chay', 'bun-cha'];

export function fixturePhoto(id: string): { photo?: Photo } {
  if (!WITH_PHOTO.includes(id)) return {};
  return {
    photo: {
      src: `/photos/${id}-large.webp`, thumb: `/photos/${id}-thumb.webp`, width: 800,
      source: 'test image', fetchedOn: '2026-11-24',
    },
  };
}
