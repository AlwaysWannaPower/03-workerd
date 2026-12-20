# Урок 9. Чего нет в workerd и как строить SaaS

## Цель

Отделить «сервисы, которые уже есть в runtime» от «платформы и продукта,
которые всё равно придётся делать самому».

## 1. Что уже есть в workerd

Это не «нужно писать с нуля»:

- Workers;
- Durable Objects;
- D1 (experimental);
- R2 (experimental);
- KV (experimental);
- Queues (experimental);
- Workflows (experimental);
- Cron Triggers;
- Static Assets;
- Cache API.

Они входят в бинарник или запускаются вокруг него. Но у них есть
ограничения self-hosted версии.

## 2. Чего нет

Полностью отсутствуют:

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

Также нет платформенных вещей Cloudflare:

- аккаунт-сервиса;
- глобальной сети/edge-кэша;
- WAF/DDoS;
- managed TLS;
- дашбордов биллинга;
- managed secrets/support.

## 3. Что придётся делать самому

Не D1/KV/R2 как таковые — они уже есть. Придётся делать:

1. **Продукт:** UI, auth, роли, тарифы, бизнес-логику, биллинг.
2. **Платформу:** ingress, TLS, backups, monitoring, deploy, key rotation.
3. **Отсутствующие сервисы:** поиск, AI, email, изображения, контейнеры —
   через внешние API или свои сервисы.

## 4. Пример стека SaaS

| Потребность | Вариант |
|---|---|
| API | Hono на workerd |
| БД | D1 или внешний PostgreSQL |
| Файлы | R2 binding или S3/MinIO |
| Фоновые задачи | Queues/Workflows или внешний брокер |
| Realtime | Durable Objects + WebSocket |
| Auth | своя реализация/библиотека |
| Платежи | внешний провайдер |
| Email | внешний SMTP/API |
| AI | внешний API или свой inference |
| Поиск | SQLite FTS / внешний Postgres / Meilisearch |
| TLS/ingress | Caddy/Nginx/HAProxy |
| Мониторинг | Prometheus/Grafana/Loki |

## 5. Сценарии

### Хочу весь каталог Cloudflare и managed-сервисы

workerd этого не даёт. Нужна платформа Cloudflare или аналоги.

### Хочу небольшой SaaS на своём сервере

Технически возможно: Hono + workerd + D1/R2/DO + внешние сервисы.
Но эксплуатацию платформы вы берёте на себя.

### Нужен production с минимальным риском

Начните с Hono на Node/Bun/Docker + PostgreSQL + S3/MinIO + Redis.
workerd можно добавить позже для WebSocket/DO/real-time или как отдельный
экспериментальный сервис.

## 6. Почему Hono — хороший выбор

Hono переносим:

- работает на Bun/Node/Deno;
- работает на workerd;
- использует Web API;
- может быть слоем бизнес-логики;
- позволяет заменить runtime без переписывания всего приложения.

Держите D1/R2/DO-адаптеры отдельно от доменной логики.

## 7. Задание

Возьмите свой будущий SaaS и выпишите для каждой функции:

- есть ли она в workerd;
- если нет — какой внешний сервис/собственный компонент её заменит;
- сколько это стоит и кто отвечает за доступность.

## 8. Что дальше

Итоговое задание и чек-лист.

