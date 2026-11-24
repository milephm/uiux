import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Photo as PhotoData } from '../domain/types';
import { useT } from '../i18n';
import { cn } from '@/lib/utils';

interface Props {
  photo: PhotoData | undefined;
  /** The name of the dish or the stall. */
  alt: string;
  /** `thumb` for lists; `large` for a cover, which shows the thumbnail at once and swaps to the large image when it has loaded. */
  size: 'thumb' | 'large';
  /** Shown when there is no photo, or none of it loads. */
  fallback: ReactNode;
  /** "Photo: beFood" on the image. */
  credit?: boolean;
  /** Moves the credit, for a cover whose lower edge is overlapped by a card. */
  creditClassName?: string;
  /** Sets the size and shape of the box; the box never changes size while the image loads. */
  className?: string;
}

/**
 * A photo of a dish or a stall in a box of fixed size, with a drawing to fall back on.
 * A logo is shown whole on a plain ground; any other photo fills the box.
 */
export function Photo({ photo, className, fallback, ...rest }: Props) {
  return (
    <span className={cn('relative block overflow-hidden bg-band', className)}>
      {photo ? <Loaded key={`${photo.src}|${photo.thumb ?? ''}`} photo={photo} fallback={fallback} {...rest} /> : fallback}
    </span>
  );
}

function Loaded({ photo, alt, size, fallback, credit = false, creditClassName }: Omit<Props, 'className' | 'photo'> & { photo: PhotoData }) {
  const tr = useT();
  const thumb = photo.thumb ?? photo.src;
  const wantsLarge = size === 'large' && photo.src !== thumb;
  const [largeState, setLargeState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [thumbFailed, setThumbFailed] = useState(false);

  const fit = photo.kind === 'logo' ? 'contain' : 'cover';
  const look = cn('absolute inset-0 size-full', fit === 'contain' ? 'object-contain p-3' : 'object-cover');
  const largeShown = wantsLarge && largeState === 'ready';
  const thumbShown = !largeShown && !thumbFailed;
  if (!largeShown && !thumbShown && (!wantsLarge || largeState === 'failed')) return <>{fallback}</>;

  return (
    <>
      {thumbShown && (
        <img src={thumb} alt={alt} data-fit={fit} className={look} decoding="async"
          loading={size === 'thumb' ? 'lazy' : undefined} onError={() => setThumbFailed(true)} />
      )}
      {wantsLarge && largeState !== 'failed' && (
        // Until it has loaded, the large image is invisible and unnamed: the thumbnail under it carries the name.
        <img src={photo.src} alt={largeShown ? alt : ''} data-fit={fit} decoding="async"
          className={cn(look, !largeShown && 'opacity-0')}
          onLoad={() => setLargeState('ready')} onError={() => setLargeState('failed')} />
      )}
      {credit && (
        <span className={cn('absolute right-2 bottom-2 rounded-full bg-overlay/70 px-2 py-0.5 text-[0.6875rem] font-medium text-overlay-foreground sun:bg-overlay', creditClassName)}>
          {tr('photo.credit', { source: photo.source })}
        </span>
      )}
    </>
  );
}
