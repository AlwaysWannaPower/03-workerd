# workerd: курс по архитектуре и работе с рантаймом

Это отдельный курс. Он не про Superset. Он про то, **что такое workerd,
почему он устроен именно так и как запустить на нём свой код через Bun**.

## Что вы получите

После курса вы будете понимать:

- чем runtime отличается от фреймворка, сборщика и облачной платформы;
- что такое V8 isolate и почему Worker не равен обычному серверу;
- как проходит HTTP-запрос через workerd;
- зачем нужны bindings и как работают D1, R2, KV, Queues и Durable Objects;
- почему Durable Object — это не просто «таблица в базе»;
- чем локальный npm-пакет `workerd` отличается от Docker/Podman-образа;
- когда достаточно локального бинарника, а когда нужен контейнер или кластер;
- какие сервисы Cloudflare в workerd отсутствуют;
- что можно сделать на self-hosted workerd, а что придётся строить самому.

## Лаборатория

```text
03-workerd/lab/
├── src/
│   ├── app.ts            Hono-маршруты: D1, R2, Durable Object
│   ├── counter.ts        Durable Object
│   ├── worker.ts         вход для workerd
│   └── domain/note.ts    валидация
├── test/                 bun test
├── scripts/build.ts      Bun.build → workerd/worker.js
├── scripts/run-podman.sh Podman-вариант
└── workerd/
    ├── wrangler.jsonc    конфигурация workerd
    └── worker.js         результат сборки
```

В лаборатории есть:

- `GET /health`;
- `GET /api/notes` и `POST /api/notes` — D1;
- `PUT /api/files/:key` и `GET /api/files/:key` — R2;
- `POST /api/counter/:name` — Durable Object.

## Быстрый старт

```bash
cd 03-workerd/lab
bun install
bun test
bun run typecheck
bun run build
```

Запуск на локальном workerd:

```bash
bun run local
```

В другом терминале:

```bash
curl http://localhost:8787/health

curl -X POST http://localhost:8787/api/notes \
  -H 'content-type: application/json' \
  -d '{"title":"Проверить D1"}'
curl http://localhost:8787/api/notes

curl -X PUT http://localhost:8787/api/files/hello.txt \
  -H 'content-type: text/plain' \
  --data 'hello workerd'
curl http://localhost:8787/api/files/hello.txt

curl -X POST http://localhost:8787/api/counter/demo
curl -X POST http://localhost:8787/api/counter/demo
```

Второй вызов counter должен вернуть `2` и сохранить значение после
перезапуска workerd.

Локальное состояние лежит в `03-workerd/lab/workerd/.cloudflare`.
Удалите эту папку, чтобы сбросить D1/R2/DO.

## Podman-вариант

```bash
cd 03-workerd/lab
bun run podman
```

Скрипт собирает `worker.js` через Bun, затем запускает образ
`docker.io/cloudflare/workerd` с:

- `--experimental` (нужен для D1/R2/DO);
- `--data-dir=/data` (состояние в volume);
- смонтированным `/app` только для чтения.

Это тот же runtime, но в контейнере. Сборка всё равно делается Bun, потому
что в образе нет esbuild.

## Как читать курс

Уроки идут по порядку. В каждом есть цель, теория, примеры из лаборатории,
проверка и задание.

| Урок | Тема |
|---|---|
| [01](lessons/01-what-is-a-runtime.md) | runtime, workerd, Bun, Hono и платформа |
| [02](lessons/02-isolates-and-execution.md) | V8 isolates, event loop, statelessness |
| [03](lessons/03-http-lifecycle.md) | fetch, Request/Response, конфигурация, версии |
| [04](lessons/04-bindings-and-services.md) | env, bindings и обзор сервисов |
| [05](lessons/05-d1-and-r2.md) | D1 и R2 на практике |
| [06](lessons/06-durable-objects.md) | Durable Objects и состояние |
| [07](lessons/07-bun-npm-podman.md) | npm-пакет, Bun и Podman |
| [08](lessons/08-self-hosting.md) | standalone, кластер, сам хостинг |
| [09](lessons/09-what-is-missing.md) | чего нет в workerd и как строить SaaS |
| [10](lessons/10-capstone.md) | итоговое задание |

## Источники

- [workerd documentation](https://workerd.dev/docs/)
- [Cloudflare compatibility](https://workerd.dev/docs/cloudflare-compat/)
- [Limitations](https://workerd.dev/docs/limitations/)
- [Security](https://workerd.dev/docs/security/)
- [Run a cluster](https://workerd.dev/docs/cluster/)
- [workerd GitHub](https://github.com/cloudflare/workerd)

