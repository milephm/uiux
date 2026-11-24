import type { Context } from 'hono';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Per-field messages of a validation failure, keyed by field path. */
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    if (fields) this.fields = fields;
  }
}

export function fail(status: number, code: string, message: string, fields?: Record<string, string>): never {
  throw new ApiError(status, code, message, fields);
}

/** The request's JSON body as an object. Anything else (not JSON, an array, null, a scalar) is a 400 with `message`. */
export async function readBody(c: Context, message: string): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    fail(400, 'invalid', message);
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) fail(400, 'invalid', message);
  return body as Record<string, unknown>;
}
