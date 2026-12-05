# Runbook de deploy e rollback

## Ambientes

| Ambiente | GitHub Environment | Proteção | Como chega lá |
|---|---|---|---|
| Staging | `staging` | nenhuma | automático após CI verde de uma tag `v*` |
| Produção | `production` | **aprovação manual** (required reviewers) | após staging passar no smoke test |

Configuração (uma vez): **Settings → Environments → New environment** (`staging` e `production`).
Em `production`, marcar *Required reviewers*. Os segredos de cada ambiente ficam em
*Environment secrets*: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STAFF_SESSION_SECRET`.

## Lançar uma versão

```bash
git switch main && git pull
git tag -a v1.4.0 -m "v1.4.0"
git push origin v1.4.0
```

1. O **CI** roda na tag e publica `ghcr.io/samufado/grx-sistema-senna:v1.4.0` (além de `v1.4` e `sha-<commit>`).
2. O workflow **Deploy** começa sozinho quando o CI termina verde: sobe a imagem em **staging** e chama `/api/health`.
3. O job de **produção** fica aguardando aprovação. Quem aprova revisa o staging e clica em *Approve and deploy*.
4. A mesma imagem (mesmo digest) sobe em produção e passa pelo smoke test.

## Rollback

A imagem de cada versão continua no GHCR, então voltar não exige rebuild:

1. **Actions → Deploy → Run workflow**
2. `image_tag` = a versão anterior estável (ex.: `v1.3.0`)
3. Aprovar o job de produção.

Em um servidor com Docker Compose, o equivalente manual é:

```bash
IMAGE_TAG=v1.3.0 docker compose pull && IMAGE_TAG=v1.3.0 docker compose up -d
curl -fsS http://localhost:3000/api/health
```

## Checklist pós-deploy

- `/api/health` retorna `status: "ok"` e a `version` esperada
- Sem erros novos nos logs (`docker logs grx-senna`)
- Fluxos críticos: login no painel, agenda do dia, agendamento público
