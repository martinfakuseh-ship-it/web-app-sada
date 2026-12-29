import { fileURLToPath } from 'node:url';
import { sessions } from './session.js';
import express from 'express';
import { validate, checkId, Invalid } from './validation.js';

function error(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function missing(res) {
  return error(res, 404, 'NOT_FOUND', 'Observation not found.');
}

export function createApp(repo) {
  const app = express();
  const base = '/api/observations';
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
  app.use(express.json({ limit: '16kb' }));
  sessions(app);
  app.use((req, res, next) => {
    if (Object.keys(req.query).length && !(req.method === 'GET' && req.path === base))
      throw new Invalid('Query parameters are only supported on the list.');
    next();
  });

  app.get(base, async (req, res) => {
    const items = await repo.list(req.session.user, validate(req.query, 'filter'));
    res.json({ items });
  });

  app.post(base, async (req, res) => {
    const item = await repo.create(req.session.user, validate(req.body, 'create'));
    res.status(201).json({ item });
  });

  app.get(base + '/:id', async (req, res) => {
    const item = await repo.get(req.session.user, checkId(req.params.id));
    if (!item) return missing(res);
    res.json({ item });
  });

  app.patch(base + '/:id', async (req, res) => {
    const item = await repo.update(req.session.user, checkId(req.params.id), validate(req.body, 'patch'));
    if (!item) return missing(res);
    res.json({ item });
  });

  app.delete(base + '/:id', async (req, res) => {
    if (!await repo.remove(req.session.user, checkId(req.params.id))) return missing(res);
    res.status(204).end();
  });

  app.use((req, res) => error(res, 404, 'ROUTE_NOT_FOUND', 'Route not found.'));
  app.use((err, req, res, next) => {
    if (err instanceof Invalid) return error(res, 400, 'INVALID_INPUT', err.message);
    if (err.status === 413) return error(res, 413, 'TOO_LARGE', 'JSON exceeds 16 KiB.');
    if (err.status === 415) return error(res, 415, 'UNSUPPORTED', 'Unsupported encoding.');
    if (err.status === 400) return error(res, 400, 'BAD_REQUEST', 'Invalid request or JSON.');
    error(res, 500, 'INTERNAL', 'Unable to complete request.');
  });
  return app;
}
