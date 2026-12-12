import type { Correction } from '../../domain/types';

/** Who sent a correction. `regular` only appears on reports saved before vendors had their own source (note D10). */
export const SOURCE_LABEL: Record<Correction['source'], string> = { vendor: 'Chủ quán', visitor: 'Du khách', regular: 'Khách quen' };
