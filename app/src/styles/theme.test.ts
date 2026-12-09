/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

const css = readFileSync(join(process.cwd(), 'src/styles/theme.css'), 'utf8');

/** The custom properties declared in the first block that opens with `selector {`. */
function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no block for ${selector}`);
  const body = css.slice(start, css.indexOf('}', start));
  const vars: Record<string, string> = {};
  for (const m of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
  return vars;
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`not a 6-digit hex colour: ${hex}`);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const root = block(':root');
const MODES: Record<string, Record<string, string>> = {
  light: root,
  dark: { ...root, ...block('.dark') },
  sun: { ...root, ...block('[data-sun="true"]') },
};

/** Text colour, then the ground it is read on. */
const PAIRS = [
  ['--foreground', '--background'], ['--muted-foreground', '--background'],
  ['--foreground', '--card'], ['--muted-foreground', '--card'],
  ['--foreground', '--band'], ['--muted-foreground', '--band'],
  ['--primary-foreground', '--primary'], ['--primary', '--background'],
  ['--ok', '--background'], ['--ok', '--ok-tint'],
  ['--foreground', '--ok-tint'], ['--foreground', '--warn-tint'], ['--foreground', '--danger-tint'],
  ['--warn-foreground', '--warn'], ['--ok-solid-foreground', '--ok-solid'],
  ['--primary', '--danger-tint'], ['--chili-foreground', '--chili'], ['--chili-strong', '--chili-soft'],
  ['--nav-foreground', '--nav'], ['--nav-active-foreground', '--cream'], ['--amber', '--night'], ['--night-foreground', '--night'],
  ['--pop-foreground', '--pop'], ['--ink-foreground', '--ink'], ['--overlay-foreground', '--overlay'],
] as const;

describe.each(Object.keys(MODES))('%s mode', (mode) => {
  test.each(PAIRS)('%s on %s is at least 4.5:1', (text, ground) => {
    const vars = MODES[mode];
    expect(vars[text], `${text} is not defined`).toBeDefined();
    expect(vars[ground], `${ground} is not defined`).toBeDefined();
    expect(contrast(vars[text], vars[ground])).toBeGreaterThanOrEqual(4.5);
  });
});
