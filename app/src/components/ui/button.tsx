import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

/** StreetBite's button looks. `sb-btn` is a hook for layout rules only; it carries no style of its own. */
const buttonVariants = cva(
  'sb-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-center text-base font-extrabold no-underline transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-[0_10px_20px_rgb(210_31_20/0.28)] hover:bg-primary-press active:bg-primary-press sun:shadow-none',
        secondary: 'border-2 border-border bg-card text-foreground hover:bg-band sun:border-2',
        ok: 'bg-ok-solid text-ok-solid-foreground',
        'danger-outline': 'border-2 border-primary bg-card text-primary',
        ghost: 'text-foreground hover:bg-band',
        link: 'justify-start font-medium text-foreground underline underline-offset-4',
      },
      size: {
        default: 'min-h-12 px-5 py-2',
        sm: 'min-h-11 px-3 py-1.5 text-sm',
        lg: 'min-h-14 px-6 py-3 text-[1.0625rem]',
        icon: 'size-11 rounded-full p-0',
      },
    },
    compoundVariants: [{ variant: 'link', class: 'px-0' }],
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

function Button({
  className, variant = 'primary', size = 'default', asChild = false, type = 'button', ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp data-slot="button" data-variant={variant} data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...(asChild ? {} : { type })} {...props} />
  );
}

export { Button, buttonVariants };
