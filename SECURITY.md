# Política de segurança

## Como reportar uma vulnerabilidade

Não abra issue pública. Use **Security → Report a vulnerability** neste repositório (ou fale direto com os mantenedores).
Respondemos em até 5 dias úteis.

## Práticas adotadas

- Segredos apenas em GitHub Secrets/Environments e em `.env.local` (fora do git).
- `npm audit` (high/critical) e CodeQL no workflow `Security`; Dependabot semanal.
- Imagem Docker com usuário não-root e sem arquivos `.env`.
- Produção protegida por environment com aprovação manual.
- Se um segredo vazar: revogar/rotacionar no provedor imediatamente, atualizar o Secret no GitHub e reimplantar.
