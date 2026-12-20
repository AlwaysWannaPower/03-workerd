# Урок 3. HTTP-жизненный цикл Worker

## Цель

Проследить путь запроса от браузера до ответа и понять, где в этом пути
находятся обработчик, bindings и конфигурация.

## 1. Цикл запроса

```text
браузер
  │ HTTP-запрос
  ▼
workerd HTTP-listener
  │ выбирает Worker по конфигурации
  ▼
fetch(request, env, ctx)
  │
  ├── await env.DB.prepare(...).all()
  ├── await env.FILES.get(...)
  └── await c.env...
  ▼
Response
  │
  ▼
браузер
```

В Hono вы не пишете `fetch` напрямую: Hono превращает `app.fetch` в
обработчик. `src/worker.ts` экспортирует Hono-приложение как default export.

```ts
import app from './app';
export default app;
```

workerd вызывает `app.fetch(request, env, ctx)`.

## 2. Request и Response — веб-стандарт

Worker оперирует стандартными объектами:

```ts
const url = new URL(request.url);
const method = request.method;
const body = await request.json();
const response = Response.json({ ok: true }, { status: 201 });
```

Можно вернуть поток:

```ts
return new Response(stream);
```

Если тело ответа не прочитано полностью, соединение может не освободиться
вовремя. Это особенно важно для WebSocket/больших файлов.

## 3. env и ctx

```ts
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // env — bindings и переменные
    // ctx — контекст выполнения
    return new Response('ok');
  },
};
```

`env` содержит то, что описано в `wrangler.jsonc`: D1, R2, KV и т.д.

`ctx` умеет:

- `waitUntil(promise)` — выполнить работу после отправки ответа;
- `passThroughOnException()` — передать ошибку дальше в некоторых
  платформах/сценариях.

## 4. compatibility_date

В конфигурации:

```jsonc
"compatibility_date": "2026-12-01"
```

Дата фиксирует набор поведения runtime. Cloudflare/workerd не ломает
старый код мгновенно при изменении API. Для production выбирайте дату,
которая уже проверена на вашем коде.

Также существуют `compatibility_flags`, но для базовых Workers они не
нужны.

## 5. Один бинарник и несколько Worker

В нашем учебном проекте один Worker. Но workerd умеет запускать несколько
Worker-ов в одном процессе через `config.capnp` и service bindings.

Для производства «один Worker» — это не «один сервер». На одной машине
может работать много изолятов и Workers.

## 6. Практика

Запустите:

```bash
bun run local
```

Посмотрите заголовок ответа:

```bash
curl -i http://localhost:8787/health
```

Теперь создайте заметку:

```bash
curl -i -X POST http://localhost:8787/api/notes \
  -H 'content-type: application/json' \
  -d '{"title":"Проверить HTTP-цикл"}'
```

Обратите внимание на статус `201`.

## 7. Типичные ошибки

- пытаться запустить `app.listen()` внутри Worker;
- забыть вернуть `Response`;
- читать `process.env` вместо `c.env`;
- считать, что `ctx.waitUntil` выполнится до отправки ответа;
- менять compatibility date без причины.

## 8. Задание

Добавьте маршрут `GET /api/info`, который возвращает:

- метод запроса;
- URL;
- значение переменной окружения, добавленной в `wrangler.jsonc` как
  `vars: { APP_NAME: "..." }`.

Проверьте его через `curl`.

## 9. Дальше

Переходим к bindings и сервисам.

