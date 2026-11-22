import type { ButtonHTMLAttributes } from 'react';
import './ui.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ok' | 'danger-outline';

export function Button({
  variant = 'primary', className, type = 'button', ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={`btn btn--${variant}${className ? ` ${className}` : ''}`} {...rest} />;
}
