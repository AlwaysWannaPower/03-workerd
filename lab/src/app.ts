import { Hono } from 'hono';
import { validateNoteInput } from './domain/note';

export type Bindings = {
  DB: D1Database;
  FILES: R2Bucket;
};

type ErrorsExecutionContext = ExecutionContext & {
  exports: {
    Counter: DurableObjectNamespace;
  };
};

const app = new Hono<{ Bindings: Bindings }>();

async function ensureNotesTable(db: D1Database): Promise<void> {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0
      )`,
    )
    .run();
}

app.get('/health', c =>
  c.json({
    ok: true,
    service: 'learn-workerd-lab',
    runtime: 'workerd',
  }),
);

app.get('/api/notes', async c => {
  await ensureNotesTable(c.env.DB);
  const result = await c.env.DB.prepare(
    'SELECT id, title, done FROM notes ORDER BY id DESC LIMIT 50',
  ).all<{ id: number; title: string; done: number }>();

  return c.json({ items: result.results });
});

app.post('/api/notes', async c => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Request body must be valid JSON' }, 400);
  }

  const validation = validateNoteInput(body);
  if (!validation.ok) {
    return c.json({ error: validation.error }, 400);
  }

  await ensureNotesTable(c.env.DB);
  const result = await c.env.DB.prepare(
    'INSERT INTO notes (title, done) VALUES (?, ?)',
  )
    .bind(validation.value.title, validation.value.done ? 1 : 0)
    .run();

  return c.json(
    {
      id: result.meta.last_row_id,
      title: validation.value.title,
      done: validation.value.done,
    },
    201,
  );
});

app.put('/api/files/:key', async c => {
  const key = c.req.param('key');
  const data = await c.req.arrayBuffer();

  await c.env.FILES.put(key, data, {
    httpMetadata: {
      contentType: c.req.header('content-type') ?? 'application/octet-stream',
    },
  });

  return c.json({ key, bytes: data.byteLength });
});

app.get('/api/files/:key', async c => {
  const object = await c.env.FILES.get(c.req.param('key'));
  if (!object) {
    return c.json({ error: 'File not found' }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  return new Response(object.body, { headers });
});

app.post('/api/counter/:name', async c => {
  const ctx = c.executionCtx as ErrorsExecutionContext;
  const id = ctx.exports.Counter.idFromName(c.req.param('name'));
  const stub = ctx.exports.Counter.get(id);

  return stub.fetch(
    new Request('http://counter/increment', {
      method: 'POST',
    }),
  );
});

app.notFound(c => c.json({ error: 'Not found' }, 404));

export default app;
