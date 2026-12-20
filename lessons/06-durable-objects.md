# Урок 6. Durable Objects

## Цель

Понять actor-модель Durable Objects, их SQLite-хранилище, одно-
последовательную обработку и место в архитектуре workerd.

## 1. Проблема обычного Worker

Worker stateless. Если нужно:

- считать сообщения в чате;
- хранить документ онлайн-редактора;
- держать WebSocket-комнату;
- вести очередь задач конкретного заказа;
- хранить AI-агента с памятью;
- сделать распределённую блокировку,

нужно состояние и гарантия, что операции над ним не перемешаются.

## 2. Durable Object — именованный объект

Durable Object — это:

- объект с именем;
- один экземпляр в рамках работы кластера/инстанса;
- собственная SQLite-база;
- SQL API и KV API для хранилища;
- WebSocket;
- alarms (запланированные события);
- последовательная обработка событий.

```ts
export class Counter {
  private readonly state: DurableObjectState;

  constructor(state: DurableObjectState, env: Bindings) {
    this.state = state;
  }

  async fetch(request: Request) {
    const current = (await this.state.storage.get<number>('count')) ?? 0;
    const next = current + 1;
    await this.state.storage.put('count', next);
    return Response.json({ count: next });
  }
}
```

## 3. Как Worker обращается к DO

В лаборатории используется новая форма через `exports`:

```jsonc
"exports": {
  "Counter": {
    "type": "durable-object",
    "storage": "sqlite"
  }
}
```

В `worker.ts` класс экспортируется:

```ts
export { Counter } from './counter';
export default app;
```

В маршруте Hono:

```ts
const ctx = c.executionCtx as ExecutionContextWithExports;
const id = ctx.exports.Counter.idFromName(c.req.param('name'));
const stub = ctx.exports.Counter.get(id);
return stub.fetch(new Request('http://counter/increment', { method: 'POST' }));
```

`idFromName('demo')` всегда даёт один и тот же объект для имени `demo`.
Разные имена — разные объекты и разные SQLite-базы.

## 4. Один поток и последовательность

Durable Object обрабатывает события последовательно. Если два HTTP-запроса
пришли к одному объекту одновременно, они не будут выполнять
`state.storage` одновременно. Это упрощает счётчики, локи, корзины и
документы.

## 5. Хранилища DO

```ts
await this.state.storage.put('key', value);
const value = await this.state.storage.get<T>('key');
await this.state.storage.delete('key');
await this.state.storage.deleteAll();
```

Для SQL:

```ts
this.state.storage.sql.exec(
  'CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, text TEXT)',
);
```

Точный API смотрите в документации workerd/Cloudflare Durable Objects.

## 6. Alarms и WebSocket

DO может:

- запланировать будильник на будущее;
- принимать WebSocket-соединения;
- оставаться активным, пока клиенты подключены;
- быть выгружен из памяти, сохраняя состояние в storage.

## 7. Кластер и лидер

В экспериментальном кластере workerd:

- один DO живёт на одном инстансе-лидере;
- лидер подтверждает запись только после сохранения в bucket;
- при остановке инстанса объект переезжает на другой;
- WebSocket-клиентам придётся переподключиться;
- объект не балансируется автоматически между узлами.

## 8. Практика

```bash
cd 03-workerd/lab
bun run local
```

```bash
curl -X POST http://localhost:8787/api/counter/demo
curl -X POST http://localhost:8787/api/counter/demo
curl -X POST http://localhost:8787/api/counter/demo
```

Ответы: `1`, `2`, `3`. Перезапустите workerd и повторите — счёт
продолжится.

Попробуйте другое имя:

```bash
curl -X POST http://localhost:8787/api/counter/other
```

Оно начнётся с `1`.

## 9. Задание

Добавьте в DO метод `reset`, который обнуляет счётчик. Продумайте, как
защитить такой метод от обычных пользователей.

## 10. Дальше

Разберём, как всё это запускать через Bun, npm-пакет и Podman.

