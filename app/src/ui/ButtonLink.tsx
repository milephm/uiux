import type { ComponentProps } from 'react';
import { Link } from 'react-router-dom';
import type { ButtonVariant } from './Button';
import './ui.css';

/** A router link that looks like a Button. Colours come from the shared .btn classes only. */
export function ButtonLink({ variant = 'primary', className, ...rest }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={`btn btn--${variant} btn--link${className ? ` ${className}` : ''}`} {...rest} />;
}
