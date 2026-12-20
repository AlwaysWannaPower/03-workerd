# Урок 5. D1 и R2 на практике

## Цель

Научиться работать с SQLite-базой D1 и объектным хранилищем R2 из Worker.

## 1. D1 — SQL-база

Пример из лаборатории:

```ts
await c.env.DB.prepare(
  `CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0
  )`,
).run();

const result = await c.env.DB.prepare(
  'SELECT id, title, done FROM notes ORDER BY id DESC LIMIT 50',
).all<{ id: number; title: string; done: number }>();
```

Вставка:

```ts
const result = await c.env.DB.prepare(
  'INSERT INTO notes (title, done) VALUES (?, ?)',
)
  .bind(title, done ? 1 : 0)
  .run();

const id = result.meta.last_row_id;
```

`bind` — это параметризованный запрос. Не склеивайте SQL-строки из
пользовательского ввода.

## 2. Особенности D1 в workerd

- база хранится в Durable Object;
- миграции не применяются автоматически — схему нужно создать кодом или
  отдельным шагом;
- нет read replicas;
- нет Time Travel;
- запись ограничена пропускной способностью одного Durable Object;
- в кластере данные едут в общий bucket;
- REST API и Dashboard Cloudflare D1 отсутствуют.

Для учебного проекта `CREATE TABLE IF NOT EXISTS` в обработчике — это
компромисс. В production лучше:

1. применить схему один раз при деплое/старте приложения;
2. хранить версию схемы;
3. не создавать таблицы на каждый HTTP-запрос;
4. использовать отдельную БД/namespace для больших нагрузок.

## 3. R2 — объектное хранилище

Запись:

```ts
const data = await c.req.arrayBuffer();
await c.env.FILES.put(key, data, {
  httpMetadata: { contentType: 'text/plain' },
});
```

Чтение:

```ts
const object = await c.env.FILES.get(key);
if (!object) {
  return c.json({ error: 'Not found' }, 404);
}

const headers = new Headers();
object.writeHttpMetadata(headers);
headers.set('etag', object.httpEtag);
return new Response(object.body, { headers });
```

R2 подходит для:

- файлов пользователей;
- изображений;
- выгрузок;
- больших JSON/CSV.

Чего нет в workerd-R2:

- публичного URL bucket;
- presigned URL;
- lifecycle-правил;
- администрирования bucket.

Если нужен публичный доступ, файл отдаёт Worker (как в лаборатории) или
отдельный прокси.

## 4. R2 vs D1 vs KV

| Что хранить | Сервис |
|---|---|
| таблицы, связи, SQL-фильтры | D1 |
| файлы и большие blob | R2 |
| ключ-значение, настройки | KV |
| состояние конкретного пользователя/чата | Durable Object |

## 5. Где лежат данные локально

В лаборатории состояние находится в:

```text
03-workerd/lab/workerd/.cloudflare/state/workerd/v1
```

Сброс:

```bash
rm -rf 03-workerd/lab/workerd/.cloudflare
```

## 6. Практика

1. Создайте 3 заметки.
2. Получите список.
3. Загрузите файл.
4. Перезапустите workerd.
5. Убедитесь, что заметки и файл на месте.

## 7. Задание

Добавьте endpoint `PATCH /api/notes/:id`, который меняет `done` с `0` на
`1`. Используйте `bind` и проверяйте, что запись действительно изменилась.

## 8. Дальше

Главная особенность workerd — Durable Objects.

