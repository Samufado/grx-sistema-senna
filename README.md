# GRX Sistema Senna

[![CI](https://github.com/Samufado/grx-sistema-senna/actions/workflows/ci.yml/badge.svg)](https://github.com/Samufado/grx-sistema-senna/actions/workflows/ci.yml)
[![Security](https://github.com/Samufado/grx-sistema-senna/actions/workflows/security.yml/badge.svg)](https://github.com/Samufado/grx-sistema-senna/actions/workflows/security.yml)
[![Deploy](https://github.com/Samufado/grx-sistema-senna/actions/workflows/deploy.yml/badge.svg)](https://github.com/Samufado/grx-sistema-senna/actions/workflows/deploy.yml)

Sistema de gestão para a barbearia **Studio Senna**: agenda, clientes, planos de assinatura,
financeiro por barbeiro, loja (Senna Shop), notificações e auditoria. Construído em
**Next.js 16 + React 19 + TypeScript**, com **Supabase (PostgreSQL)** como banco.

> **Projeto Final – Integração DevOps (CEUB).** Este repositório aplica ao sistema um fluxo DevOps completo:
> GitHub Flow com Pull Requests, CI no GitHub Actions, imagem Docker publicada no GHCR, estratégia de CD
> (staging → produção com rollback por tag) e práticas de DevSecOps e observabilidade.

## Integrantes

| Integrante | Papel no projeto |
|---|---|
| Felipe ([@Samufado](https://github.com/Samufado)) | Pipeline CI/CD, Docker/GHCR, repositório |
| Luis Gustavo Escobar Costa | Testes automatizados, DevSecOps, documentação |
| Ruan Cerveira Crelier Brasil | Autor do sistema base ([ruancerveira/grx-sistema-senna](https://github.com/ruancerveira/grx-sistema-senna)), arquitetura da API |

## Sumário

1. [A API](#a-api)
2. [Tecnologias](#tecnologias)
3. [Como rodar](#como-rodar)
4. [Como testar](#como-testar)
5. [Branches e Pull Requests](#branches-e-pull-requests)
6. [Pipeline de CI](#pipeline-de-ci)
7. [Execução com sucesso e execução com falha](#execução-com-sucesso-e-execução-com-falha)
8. [Artefato: imagem Docker no GHCR](#artefato-imagem-docker-no-ghcr)
9. [Estratégia de CD (deploy)](#estratégia-de-cd-deploy)
10. [DevSecOps](#devsecops)
11. [Observabilidade](#observabilidade)
12. [Variáveis de ambiente](#variáveis-de-ambiente)

## A API

A API fica em `src/app/api` (Route Handlers do Next.js, runtime Node.js). As entradas são validadas com **Zod**
e o acesso ao banco passa pela camada `src/lib/db` (repositórios).

| Rota | Método | Descrição |
|---|---|---|
| `/api/health` | GET | Health check: status, banco configurado, versão, commit, ambiente e uptime |
| `/api/auth/*` | POST | Login/logout do painel (cookie HttpOnly assinado) |
| `/api/staff/state` | GET | Snapshot do painel (agenda, clientes, planos, financeiro) por barbeiro |
| `/api/staff/mutate` | POST | Mutações do painel com trilha de auditoria |
| `/api/public/*` | GET/POST | Agendamento público e portal do cliente (com rate limit) |
| `/api/infinitepay/create-checkout`, `/api/webhooks/infinitepay` | POST | Checkout e webhook de pagamento (InfinitePay) |
| `/api/notifications/*`, `/api/cron/*` | GET | Lembretes e aniversários (protegidos por `CRON_SECRET`) |
| `/api/log` | POST | Telemetria do front (log estruturado, com limite de payload) |

Exemplo:

```bash
curl http://localhost:3000/api/health
# {"status":"degraded","database":false,"version":"v1.4.0","commit":"…","environment":"local","uptimeSeconds":12,"timestamp":"…"}
```

## Tecnologias

- **App:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Zustand, SWR, Zod
- **Banco:** Supabase (PostgreSQL + RLS), migrations em `supabase/migrations`
- **Testes:** Vitest
- **Qualidade:** ESLint (`eslint-config-next`), `tsc --noEmit`
- **DevOps:** GitHub Actions, Docker (multi-stage, Node 24 Alpine), GitHub Container Registry (GHCR), Docker Compose
- **Segurança:** GitHub Secrets e Environments, `npm audit`, CodeQL, Dependabot

## Como rodar

### Pré-requisitos
Node.js 24 (ver `.nvmrc`) e npm — ou apenas Docker.

### Local (modo desenvolvimento)

```bash
git clone https://github.com/Samufado/grx-sistema-senna.git
cd grx-sistema-senna
cp .env.example .env.local   # preencha as chaves (sem elas o app sobe em modo "degraded")
npm ci
npm run dev                  # http://localhost:3000
```

### Com Docker Compose

```bash
docker compose up --build            # build local da imagem
# ou usando a imagem publicada no GHCR:
IMAGE_TAG=v1.4.0 docker compose up
```

O `docker-compose.yml` lê as variáveis do `.env.local` (se existir), expõe a porta `3000`, tem `healthcheck`
em `/api/health` e rotação de logs.

### Apenas Docker

```bash
docker run -p 3000:3000 --env-file .env.local ghcr.io/samufado/grx-sistema-senna:v1.4.0
```

## Como testar

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript sem emitir arquivos
npm run test:ci     # Vitest (execução única)
npm run build       # build de produção
```

São **mais de 250 testes** automatizados em `src/**/*.test.ts`, entre eles:

| Arquivo | O que cobre |
|---|---|
| `src/lib/finance.test.ts` | Faturamento por barbeiro, visão do gestor, semana estrita e **taxa da maquininha** (`calculateCardFee`) |
| `src/app/api/health/route.test.ts` | Health check: `ok`/`degraded`, versão, commit e ambiente |
| `src/app/api/staff/state/route.test.ts` | Snapshot do painel e isolamento entre barbeiros |
| `src/lib/auth/staff-cookie.test.ts` | Assinatura e expiração do cookie de sessão |
| `src/lib/db/repositories/*.test.ts` | Repositórios de agenda, clientes, produtos, finanças e assinaturas |
| `src/lib/mercadopago/status.test.ts` | Mapeamento de status de pagamento |

## Branches e Pull Requests

Usamos **GitHub Flow**: `main` está sempre pronta para deploy, e toda mudança entra por uma branch curta e
um Pull Request com o CI verde. Os commits seguem o padrão **Conventional Commits** (`feat:`, `fix:`, `ci:`, `docs:`…).

| Branch | Pull Request | Conteúdo |
|---|---|---|
| `feat/ci-pipeline` | [#1](https://github.com/Samufado/grx-sistema-senna/pull/1) | Pipeline de CI (lint, typecheck, testes, build, artefatos) |
| `feat/docker-ghcr` | [#2](https://github.com/Samufado/grx-sistema-senna/pull/2) | Dockerfile, Compose, health check e publicação no GHCR |
| `feat/devsecops` | [#3](https://github.com/Samufado/grx-sistema-senna/pull/3) | npm audit, CodeQL, Dependabot e política de segurança |
| `feat/card-fee` | [#4](https://github.com/Samufado/grx-sistema-senna/pull/4) | Taxa da maquininha — inclui a **falha controlada** e a correção |
| `feat/cd-deploy` | [#5](https://github.com/Samufado/grx-sistema-senna/pull/5) | Workflow de deploy staging → produção e rollback |
| `docs/readme` | [#17](https://github.com/Samufado/grx-sistema-senna/pull/17) | Esta documentação e a versão 1.4.0 |
| `dependabot/*` | [PRs do Dependabot](https://github.com/Samufado/grx-sistema-senna/pulls?q=is%3Apr+author%3Aapp%2Fdependabot) | Atualizações automáticas de dependências (revisadas antes do merge) |

Para contribuir:

```bash
git switch -c feat/minha-mudanca
git commit -m "feat(agenda): descreve a mudança"
git push -u origin feat/minha-mudanca   # abra o PR para main; o merge exige CI verde
```

## Pipeline de CI

Arquivo: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) — dispara em **todo push** e em **pull_request para `main`**.

```
checkout → setup-node 24 (cache npm) → npm ci
   ├── Lint e typecheck  (eslint + tsc --noEmit)
   └── Testes (Vitest)   (relatório JUnit como artefato)
            └── Build de produção (next build → artefato .tar.gz)
                     └── Imagem Docker (build, smoke test em /api/health, push no GHCR em main/tags)
```

Artefatos gerados em cada execução (aba **Actions → execução → Artifacts**):

- `test-report` — relatório JUnit dos testes
- `grx-sistema-senna-build` — build standalone do Next.js empacotado
- Imagem Docker no GHCR (ver abaixo)

## Execução com sucesso e execução com falha

| Execução | Link | O que aconteceu |
|---|---|---|
| ✅ Sucesso | [CI #14 na `main`](https://github.com/Samufado/grx-sistema-senna/actions/runs/47560250796) | Pipeline completo verde: lint, typecheck, testes, build e imagem |
| ❌ Falha controlada | [CI #13 (PR #4)](https://github.com/Samufado/grx-sistema-senna/actions/runs/47560220857) | Um refactor em `calculateCardFee` passou a arredondar a taxa **antes** de converter para centavos (`Math.round(amount * rate)`), cobrando R$ 1,00 em vez de R$ 1,19 no débito de R$ 60. Os testes de `finance.test.ts` pegaram o erro e o job **Testes (Vitest)** falhou, bloqueando o build e a imagem |
| ✅ Correção | [CI #30 (PR #4)](https://github.com/Samufado/grx-sistema-senna/actions/runs/47560434906) | O commit `fix(finance)` voltou o cálculo para centavos; os testes passaram e o PR foi liberado |

Isso mostra o CI cumprindo seu papel: **o bug nunca chegou à `main` nem virou imagem**.

Antes da falha controlada houve também uma **falha real**: a [primeira execução do CI (#1)](https://github.com/Samufado/grx-sistema-senna/actions/runs/47558125097)
reprovou o código-base (15 arquivos de teste quebrando no import de `server-only` e 223 erros de lint herdados).
A correção entrou no próprio [PR #1](https://github.com/Samufado/grx-sistema-senna/pull/1), e o
[CI #2](https://github.com/Samufado/grx-sistema-senna/actions/runs/47558673640) ficou verde.

## Artefato: imagem Docker no GHCR

- **Registro:** `ghcr.io/samufado/grx-sistema-senna` (aba **Packages** do repositório)
- **Tags geradas automaticamente** (`docker/metadata-action`):
  - `v1.4.0` e `v1.4` — versão semântica, a partir de tags git `v*`
  - `sha-<commit>` — rastreabilidade exata do commit
  - `latest` — último build da `main`
- **Imagem:** multi-stage, `node:24-alpine`, usuário **não-root**, saída `standalone` do Next.js e `HEALTHCHECK` embutido.
  Versão e commit entram como `APP_VERSION`/`APP_COMMIT` e aparecem no `/api/health`.

```bash
docker pull ghcr.io/samufado/grx-sistema-senna:v1.4.0
```

> O pacote no GHCR é privado (a visibilidade dele é separada da do repositório): para o `docker pull` é preciso
> `docker login ghcr.io` com um token que tenha `read:packages`.

## Estratégia de CD (deploy)

Arquivo: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). O auto-deploy por push na Vercel
está **desativado** (`vercel.json → git.deploymentEnabled: false`): quem decide o que vai para o ar é o pipeline.

1. **Release:** criar uma tag `vX.Y.Z` na `main` → o CI gera e publica a imagem com essa tag.
2. **Staging:** com o CI verde, o workflow *Deploy* sobe **a mesma imagem** no environment `staging` e roda o smoke test em `/api/health`.
3. **Produção (portão manual):** produção **nunca** sobe sozinha. Depois de validar o staging, alguém do time roda *Actions → Deploy → Run workflow* com `target = production`; a mesma imagem vai para o environment `production` e passa pelo smoke test.
4. **Rollback:** *Actions → Deploy → Run workflow* informando a **tag anterior** (ex.: `v1.3.0`) e `target = production`. Como as imagens são imutáveis e versionadas, voltar é só reimplantar a tag anterior, sem rebuild.

Runbook completo em [`docs/DEPLOY.md`](docs/DEPLOY.md). Em repositório público (ou plano Pro) dá para somar
*Required reviewers* ao environment `production`, e o job passa a esperar aprovação também no GitHub.

Os segredos de cada ambiente (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STAFF_SESSION_SECRET`…)
ficam em **Settings → Environments → staging / production**, nunca no código.

## DevSecOps

- **Segredos:** só em GitHub Secrets/Environments e `.env.local` (ignorado pelo git). O `.env.example` documenta as chaves sem valores.
- **Histórico limpo:** este repositório nasceu com histórico novo, sem backups com dados de clientes nem chaves que existiam no repositório de origem.
- **npm audit:** [`security.yml`](.github/workflows/security.yml) falha se houver vulnerabilidade *high/critical* nas dependências de produção (em PRs, na `main` e toda segunda-feira).
- **CodeQL:** análise estática de JavaScript/TypeScript (`security-extended`) no mesmo workflow. Os alertas aparecem em **Security → Code scanning**. (Enquanto o repositório era privado o job ficava pulado, porque code scanning em repositório privado exige GitHub Advanced Security.)
- **Dependabot:** [`dependabot.yml`](.github/dependabot.yml) abre PRs semanais para npm, GitHub Actions e a imagem base do Docker.
- **Container:** usuário não-root, imagem mínima Alpine, sem `.env` dentro da imagem (`.dockerignore`).
- **App:** validação com Zod, rate limit nas rotas públicas, rotas de cron protegidas por `CRON_SECRET`, cookie de sessão HttpOnly assinado, cabeçalhos de segurança (HSTS, X-Frame-Options, nosniff) em `next.config.ts`.

Veja também [`SECURITY.md`](SECURITY.md).

## Observabilidade

- **Health check:** `GET /api/health` → `status` (`ok`/`degraded`), `database`, `version`, `commit`, `environment`, `uptimeSeconds`, `timestamp`. É usado pelo `HEALTHCHECK` do Docker, pelo Compose e pelos smoke tests do CI/CD.
- **Logs estruturados:** o health check e a rota `/api/log` registram JSON em stdout (coletável por `docker logs` ou qualquer agregador); o Compose faz rotação (`10m` × 3).
- **Trilha de auditoria:** as mutações do painel gravam na tabela `audit_log` (Supabase) e podem ser consultadas na tela **Auditoria** do sistema.
- **Pipeline:** resumo do deploy no *Job Summary* do Actions, relatório JUnit dos testes como artefato.

## Variáveis de ambiente

Todas estão documentadas em [`.env.example`](.env.example). As principais:

| Variável | Onde | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | público | Conexão do Supabase no navegador |
| `SUPABASE_SERVICE_ROLE_KEY` | servidor (Secret) | Acesso server-side ao banco |
| `STAFF_SESSION_SECRET`, `STAFF_EMAIL`, `STAFF_PASSWORD` | servidor (Secret) | Login do painel |
| `MERCADOPAGO_ACCESS_TOKEN`, `MERCADOPAGO_WEBHOOK_SECRET` | servidor (Secret) | Pagamentos |
| `CRON_SECRET` | servidor (Secret) | Proteção das rotas de cron |
| `APP_ENV`, `APP_VERSION`, `APP_COMMIT` | container | Exibidas no `/api/health` |

---

Sistema base desenvolvido por Ruan Cerveira ([repositório original](https://github.com/ruancerveira/grx-sistema-senna)).
