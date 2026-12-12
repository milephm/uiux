import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { Env } from './env';
import { ApiError, fail } from './http';
import type { ApiErrorBody } from '../src/shared/api';
import { accountRoutes } from './routes/accounts';
import { hookRoutes } from './routes/hooks';
import { dispatchOutbox } from './dispatch';
import { adminRoutes } from './routes/admin';
import { adminEditRoutes } from './routes/adminEdit';
import { photoRoutes } from './routes/photos';
import { publicRoutes } from './routes/public';
import { sayRoutes } from './routes/say';
import { translateRoutes } from './routes/translate';
import { registrationRoutes } from './routes/registrations';
import { vendorRoutes } from './routes/vendor';

export const app = new Hono<{ Bindings: Env }>().basePath('/api');

app.use('*', async (c, next) => {
  // The channels' webhooks come from Zalo's and the SMS gateway's servers: no Origin; they check a signature instead.
  const isHook = c.req.path.startsWith('/api/hooks/');
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD' && !isHook) {
    if (c.req.header('Origin') !== new URL(c.req.url).origin) {
      fail(403, 'forbidden_origin', 'Cross-origin or missing Origin header');
    }
    const type = c.req.header('Content-Type') ?? '';
    // A photo upload is the image itself; its route checks the type.
    const isUpload = c.req.path === '/api/admin/photos';
    if (!isUpload && !/^application\/json\s*(;|$)/i.test(type)) {
      fail(400, 'invalid', 'Content-Type must be application/json');
    }
  }
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
});
app.use('*', dispatchOutbox);

app.onError((err, c) => {
  const known = err instanceof ApiError;
  if (!known) console.error(err);
  const status = (known ? err.status : 500) as ContentfulStatusCode;
  const body: ApiErrorBody = {
    error: {
      code: known ? err.code : 'internal',
      message: known ? err.message : 'Internal error',
      ...(known && err.fields ? { fields: err.fields } : {}),
    },
  };
  return c.json(body, status, { 'Cache-Control': 'no-store' });
});

app.notFound((c) =>
  c.json({ error: { code: 'not_found', message: 'Not found' } }, 404, { 'Cache-Control': 'no-store' }),
);

app.get('/health', (c) => c.json({ ok: true }));
app.route('/', publicRoutes);
app.route('/', sayRoutes);
app.route('/', translateRoutes);
app.route('/', vendorRoutes);
app.route('/', adminRoutes);
app.route('/', accountRoutes);
app.route('/', hookRoutes);
app.route('/', adminEditRoutes);
app.route('/', photoRoutes);
app.route('/', registrationRoutes);
