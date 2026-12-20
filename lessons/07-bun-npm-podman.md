# Урок 7. Bun, npm-пакет workerd и Podman

## Цель

Понять, какими способами можно запускать workerd и почему в учебном
проекте используются Bun + npm-пакет, а Podman — как второй вариант.

## 1. Три разных инструмента

| Инструмент | Что делает |
|---|---|
| Bun | собирает TypeScript/JS, запускает тесты, может запускать обычные серверы |
| пакет `workerd` | ставит бинарник workerd и даёт команду `workerd` |
| Podman-образ `cloudflare/workerd` | тот же workerd в контейнере |

Важно: **Bun не исполняет Worker вместо workerd**. Bun собирает код
в `worker.js`, а workerd его исполняет.

## 2. Почему нужен сборщик

Workerd получает готовый JavaScript-модуль. Он не обязан понимать
TypeScript и импортировать npm-пакеты как сборщик.

Поэтому в проекте есть три шага:

```text
TypeScript → Bun.build → workerd/worker.js → workerd
```

`scripts/build.ts`:

```ts
await Bun.build({
  entrypoints: ['src/worker.ts'],
  outdir: 'workerd',
  target: 'browser',
  format: 'esm',
  naming: 'worker.js',
});
```

`target: 'browser'` выбран потому, что Workers — Web-платформа, а не Node:
в ней есть `fetch`, `Request`, `Response`, `crypto`, но нет обычного
`fs`.

## 3. Вариант A: npm-пакет workerd на своей машине

В `package.json`:

```json
{
  "devDependencies": {
    "workerd": "^1.20261216.1"
  }
}
```

Установка:

```bash
bun install
```

Запуск:

```bash
bun run build
./node_modules/.bin/workerd serve --experimental workerd
```

Или коротко:

```bash
bun run local
```

Плюсы:

- максимально быстро;
- не нужен Podman;
- легко отлаживать;
- state лежит рядом, в `workerd/.cloudflare`.

Минусы:

- процесс имеет те же права, что и ваш пользователь;
- нет изоляции контейнера;
- для production нужен свой процесс-менеджер, TLS-прокси и мониторинг.

## 4. Вариант B: Podman-образ

Образ `docker.io/cloudflare/workerd`:

- базируется на distroless;
- работает не от root;
- не содержит shell и esbuild;
- по умолчанию запускает `workerd serve /app` и слушает 8787;
- дополнительные аргументы дописываются к команде.

Запуск:

```bash
cd 03-workerd/lab
bun run podman
```

Скрипт делает:

```text
bun run build
     ↓
workerd/worker.js
     ↓ монтируется в /app:ro
podman run -p 8787:8787 \
  -v workerd:/app:ro \
  -v data-volume:/data \
  cloudflare/workerd \
  --experimental --data-dir=/data
```

Флаг `--experimental` нужен для D1/R2/DO. `--data-dir=/data` переносит
состояние на volume, чтобы оно не пропадало.

В образе нет esbuild, поэтому `wrangler.jsonc` должен содержать:

```jsonc
"no_bundle": true
```

## 5. Вариант C: Wrangler

Wrangler — инструмент разработки/деплоя Cloudflare. Он умеет запускать
локальный workerd, собирать проект и деплоить в облако.

Для нашего курса Wrangler не обязателен: мы явно показываем, что Bun
собирает, а workerd исполняет. Это лучше для понимания и self-hosted
сценария.

## 6. Что выбрать

Рекомендация:

| Задача | Что использовать |
|---|---|
| учиться, отлаживать Worker | npm-пакет `workerd` + Bun |
| проверить поведение в контейнере | Podman-образ |
| production на своём сервере | systemd/контейнер + reverse proxy + мониторинг |
| экспериментальный кластер | несколько workerd + общий S3-совместимый bucket |

Podman **не лучше и не хуже** сам по себе. Он решает другие задачи:
изоляцию, воспроизводимость, единый образ, ограничение прав. Для обучения
локальный бинарник проще; для эксплуатации контейнер или systemd — дело
вкуса и требований.

## 7. Практика

Локально:

```bash
cd 03-workerd/lab
bun run local
```

В другом терминале:

```bash
curl http://localhost:8787/health
curl -X POST http://localhost:8787/api/notes \
  -H 'content-type: application/json' \
  -d '{"title":"Проверить Bun + workerd"}'
curl http://localhost:8787/api/notes
```

Podman (если он настроен):

```bash
bun run podman
```

Те же запросы на 8787.

## 8. Частые ошибки

| Ошибка | Причина |
|---|---|
| `workerd` не найден | не установлен пакет или не выполнен `bun install` |
| образ падает на `no_bundle` | в образе нет esbuild |
| D1/R2 не работают | забыт `--experimental` |
| состояние пропало в контейнере | не смонтирован `/data` или нет `--data-dir` |
| `Bun.serve` не работает | Bun-код попал в Worker |
| TypeScript не собирается | сборка не выполняется, workerd не транспилирует TS |

## 9. Задание

Сравните:

1. время запуска локального workerd;
2. поведение после перезапуска с `--data-dir` и без него в Podman;
3. размер `worker.js` до и после минификации.

## 10. Дальше

Переходим к self-hosted варианту и кластеру.

