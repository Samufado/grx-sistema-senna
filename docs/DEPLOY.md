# Runbook de deploy e rollback

## Ambientes

| Ambiente | GitHub Environment | Proteção | Como chega lá |
|---|---|---|---|
| Staging | `staging` | nenhuma | automático após CI verde de uma tag `v*` |
| Produção | `production` | **disparo manual** de quem valida o staging | *Run workflow* com `target = production` |

Os dois environments já existem em **Settings → Environments**. Os segredos de cada ambiente ficam em
*Environment secrets*: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STAFF_SESSION_SECRET`.

> Em repositório público (ou plano Pro/Team), dá para somar *Required reviewers* ao environment
> `production`: o job passa a esperar aprovação no próprio GitHub, além do disparo manual.

## Lançar uma versão

```bash
git switch main && git pull
git tag -a v1.4.0 -m "v1.4.0"
git push origin v1.4.0
```

1. O **CI** roda na tag e publica `ghcr.io/samufado/grx-sistema-senna:v1.4.0` (além de `v1.4` e `sha-<commit>`).
2. O workflow **Deploy** começa sozinho quando o CI termina verde: sobe a imagem em **staging** e chama `/api/health`.
3. Quem valida o staging aprova a promoção: **Actions → Deploy → Run workflow** com `image_tag = v1.4.0` e `target = production`.
4. A mesma imagem passa de novo pelo staging e sobe em produção com smoke test.

## Rollback

A imagem de cada versão continua no GHCR, então voltar não exige rebuild:

1. **Actions → Deploy → Run workflow**
2. `image_tag` = a versão anterior estável (ex.: `v1.3.0`)
3. `target` = `production`.

Em um servidor com Docker Compose, o equivalente manual é:

```bash
IMAGE_TAG=v1.3.0 docker compose pull && IMAGE_TAG=v1.3.0 docker compose up -d
curl -fsS http://localhost:3000/api/health
```

## Checklist pós-deploy

- `/api/health` retorna `status: "ok"` e a `version` esperada
- Sem erros novos nos logs (`docker logs grx-senna`)
- Fluxos críticos: login no painel, agenda do dia, agendamento público
