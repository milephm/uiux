import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ButtonSize, ButtonVariant } from './Button';

/** A router link that looks like a Button. */
export function ButtonLink({ variant = 'primary', size = 'default', className, ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link data-variant={variant} className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
}
