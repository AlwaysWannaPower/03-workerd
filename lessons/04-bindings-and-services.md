# Урок 4. Bindings и сервисы

## Цель

Понять, как Worker получает доступ к базе, файлам, очереди и другим
возможностям, и какие сервисы реально есть в workerd.

## 1. Binding — это «порт» к возможностям

Worker-код не открывает локальный файл и не подключается к Redis по
случайному адресу. Возможности передаются через `env`:

```ts
type Env = {
  DB: D1Database;
  FILES: R2Bucket;
};

export default {
  async fetch(request: Request, env: Env) {
    const result = await env.DB.prepare('SELECT 1').first();
    return Response.json(result);
  },
};
```

В Hono то же самое:

```ts
const app = new Hono<{ Bindings: Env }>();

app.get('/api/notes', async c => {
  const result = await c.env.DB.prepare('SELECT 1').first();
  return c.json(result);
});
```

Binding описывается в конфигурации:

```jsonc
"d1_databases": [
  { "binding": "DB", "database_name": "notes", "database_id": "notes" }
],
"r2_buckets": [
  { "binding": "FILES", "bucket_name": "lesson-files" }
]
```

Имя `binding` становится ключом в `env`/`c.env`.

## 2. Какие сервисы есть в workerd

Статус на 2026-12-20 (проверяйте актуальную документацию):

| Сервис | Статус |
|---|---|
| Workers | поддерживается |
| Durable Objects | поддерживается |
| Durable Object Facets | поддерживается |
| D1 | experimental |
| R2 | experimental |
| KV | experimental |
| Queues | experimental |
| Workflows | experimental |
| Cron Triggers | experimental |
| Static Assets | experimental |
| Cache API | experimental |
| Rate limiting | experimental, на инстанс |
| Python Workers | experimental |
| Dynamic Workers | experimental |

Для experimental в локальном запуске нужен флаг:

```bash
workerd serve --experimental workerd
```

Именно поэтому в лаборатории D1/R2/DO запускаются с `--experimental`.

## 3. Чего нет

В workerd отсутствуют:

- Workers AI;
- AI Search;
- Vectorize;
- Hyperdrive;
- Browser Rendering;
- Images;
- Stream;
- Media Transformations;
- Email Workers;
- Containers;
- Pipelines;
- Workers for Platforms;
- VPC Services;
- mTLS certificates.

Это не означает, что на workerd нельзя сделать приложение с AI, поиском
или email. Это означает, что эти возможности нужно взять из внешнего API,
своего сервиса или другой инфраструктуры.

## 4. Сервис — не «база из коробки» в облачном смысле

Например, D1 в workerd:

- хранит SQLite-базу в состоянии Durable Object;
- работает локально или в общем bucket кластера;
- не применяет миграции автоматически;
- не даёт read replicas и Time Travel;
- имеет пропускную способность записи одного Durable Object.

R2 в workerd:

- хранит объекты локально/в bucket;
- даёт API `get/put/delete/list`;
- не даёт presigned URL и lifecycle-правил платформы.

Это нормальные ограничения runtime-реализации. Их нужно учитывать при
проектировании.

## 5. Практика

Запустите лабораторию:

```bash
cd 03-workerd/lab
bun run local
```

Проверьте D1:

```bash
curl -X POST http://localhost:8787/api/notes \
  -H 'content-type: application/json' \
  -d '{"title":"Разобраться с bindings"}'
curl http://localhost:8787/api/notes
```

Проверьте R2:

```bash
curl -X PUT http://localhost:8787/api/files/example.txt \
  -H 'content-type: text/plain' \
  --data 'object storage'
curl http://localhost:8787/api/files/example.txt
```

Теперь перезапустите workerd. Данные должны сохраниться в
`workerd/.cloudflare`.

## 6. Задание

Добавьте в `wrangler.jsonc`:

```jsonc
"vars": {
  "APP_NAME": "my-workerd-lab"
}
```

Типизируйте это в `Bindings` и добавьте в `/health` поле `app`.

## 7. Дальше

Подробно разберём D1 и R2.

