import type { ComponentProps } from 'react';
import { Button as BaseButton } from '@/components/ui/button';

export type ButtonVariant = 'primary' | 'dark' | 'soft' | 'secondary' | 'ok' | 'danger-outline' | 'ghost' | 'link';
export type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

export function Button(props: Omit<ComponentProps<typeof BaseButton>, 'variant' | 'size' | 'asChild'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <BaseButton {...props} />;
}
