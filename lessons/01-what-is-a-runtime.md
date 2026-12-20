# Урок 1. Runtime, workerd, Bun, Hono и платформа

## Цель

Разложить по полкам четыре разные вещи, которые часто называют «workerd»:
язык, runtime, фреймворк и платформу.

## 1. Язык, runtime, framework, platform

**JavaScript/TypeScript** — язык. Сам по себе он не умеет открывать порты,
читать файлы и отвечать на HTTP.

**Runtime** — среда, которая исполняет код и даёт ему API:

- Node.js: `process`, `fs`, `http`;
- Bun: `Bun.serve`, `Bun.file`, Node-совместимые API;
- браузер: `window`, `document`, `fetch`;
- workerd: `fetch(request, env, ctx)`, Web API и bindings.

**Фреймворк** — библиотека поверх runtime, которая упрощает код. Hono —
пример. Один и тот же Hono-код может работать на Bun, Node, Deno и workerd.

**Платформа** — инфраструктура вокруг runtime: сеть, балансировщики,
хранилища, биллинг, аккаунты, деплой, мониторинг. Cloudflare Workers —
коммерческая платформа. workerd — открытый runtime, на котором она
работает.

## 2. Чем workerd отличается от Node/Bun

Обычный серверный runtime:

```text
процесс
  ├── файловая система
  ├── сокеты
  ├── environment
  ├── модули
  └── долгоживущая память процесса
```

Worker runtime:

```text
HTTP-listener
     │
     ▼
изолят с кодом Worker
     │  fetch(request, env, ctx)
     ▼
Response
```

В Worker нет привычного `server.listen()` внутри кода. HTTP-listener создаёт
конфигурация, а ваш код получает уже готовый `Request`.

Вместо файловой системы Worker получает **bindings**:

- `env.DB` — D1;
- `env.FILES` — R2;
- `env.CACHE` — KV;
- Durable Object namespace;
- переменные и секреты.

## 3. workerd, а не Cloudflare Workers

workerd — открытый runtime под Apache-2.0. Он написан на C++/V8 и
используется в production Cloudflare. В open-source варианте вы можете
запускать его:

- как локальный бинарник из npm-пакета `workerd`;
- в Docker/Podman-образе `cloudflare/workerd`;
- под systemd/Docker/Kubernetes;
- как экспериментальный кластер.

Но workerd не даёт всего, что даёт платформа Cloudflare: глобальной сети,
аккаунт-сервиса, биллинга, WAF, части managed-сервисов и т.п.

## 4. Практика

Посмотрите на лабораторию:

```bash
cd 03-workerd/lab
ls src
```

Откройте `scripts/build.ts`. Bun собирает `src/worker.ts` в
`workerd/worker.js`. Затем workerd читает `wrangler.jsonc` и запускает
этот файл.

Запустите:

```bash
bun run local
```

В другом терминале:

```bash
curl http://localhost:8787/health
```

Ответ:

```json
{"ok":true,"service":"learn-workerd-lab","runtime":"workerd"}
```

## 5. Проверка понимания

Ответьте:

1. Bun — это runtime или фреймворк?
2. Hono — это runtime или фреймворк?
3. Может ли Hono-приложение работать и на Bun, и на workerd?
4. Где в workerd живёт HTTP-сервер: в вашем коде или в конфигурации?

Правильные ответы: Bun — runtime и инструменты; Hono — фреймворк; да;
HTTP-listener настраивается конфигурацией workerd.

## 6. Задание

Найдите в `workerd/wrangler.jsonc` поля:

- `main`;
- `compatibility_date`;
- `d1_databases`;
- `r2_buckets`;
- `exports`.

Объясните, что каждое из них делает.

## 7. Дальше

В следующем уроке — как workerd исполняет код и почему две «одинаковые»
переменные в двух запросах могут не совпадать.

