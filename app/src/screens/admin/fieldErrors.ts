/** Messages keyed by field path (`price.max`, `ingredients.0.vi`), as the validator and the server give them. */
export type FieldErrors = Record<string, string>;

/** The message of `path` itself, else of the first field below it (`busyHours.2` for `busyHours`). */
export function errorOf(errors: FieldErrors, path: string): string | undefined {
  if (errors[path] !== undefined) return errors[path];
  const below = Object.keys(errors).find((k) => k.startsWith(`${path}.`));
  return below === undefined ? undefined : errors[below];
}

/** Messages of fields the form has no place for (so they are not lost). */
export function strayErrors(errors: FieldErrors, known: readonly string[]): string[] {
  return Object.entries(errors).filter(([k]) => !known.includes(k.split('.')[0])).map(([, m]) => m);
}
