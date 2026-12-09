import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

/** StreetBite's button looks. `sb-btn` is a hook for layout rules only; it carries no style of its own. */
const buttonVariants = cva(
  'sb-btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-center text-base leading-5 font-bold no-underline transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      // The four looks of the design (Primary, Dark, Soft, Outline), plus `ok` for "open", and the quiet `ghost` and `link`.
      variant: {
        primary: 'bg-chili text-chili-foreground hover:bg-chili-strong active:bg-chili-strong',
        dark: 'bg-ink text-ink-foreground hover:bg-ink/90',
        soft: 'bg-chili-soft text-chili-strong hover:bg-chili-soft/80',
        secondary: 'border-[1.5px] border-border bg-card text-foreground hover:bg-band sun:border-2',
        ok: 'bg-ok-solid text-ok-solid-foreground',
        'danger-outline': 'bg-chili-soft text-chili-strong hover:bg-chili-soft/80',
        ghost: 'text-foreground hover:bg-band',
        link: 'justify-start font-medium! text-foreground underline underline-offset-4',
      },
      // L is 56 px high with 16 px bold text, S is 44 px with 13 px semibold (`default` and `lg` are both L).
      size: {
        default: 'min-h-14 px-6 py-2',
        sm: 'min-h-11 px-4 py-1.5 text-[13px]! leading-4 font-semibold!',
        lg: 'min-h-14 px-6 py-2',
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
