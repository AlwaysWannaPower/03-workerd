# workerd lab

Практика к курсу [`../README.md`](../README.md).

```bash
bun install
bun test
bun run typecheck
bun run build
bun run local
```

Локальный workerd слушает `http://localhost:8787`.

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

Сброс локального состояния:

```bash
rm -rf workerd/.cloudflare
```

Podman:

```bash
bun run podman
```

