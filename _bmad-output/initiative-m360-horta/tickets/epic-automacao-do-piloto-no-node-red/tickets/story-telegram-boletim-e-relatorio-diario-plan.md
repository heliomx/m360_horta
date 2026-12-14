---
ticket: 4
type: feature
status: done
v6_key: "2-4-telegram-boletim-e-relatorio-diario"
---

# Plano mínimo (migrado de v6) — Telegram, boletim e relatório diário

> Registro de build individual (`2-4-telegram-boletim-e-relatorio-diario.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como produtor, quero avisos e um relatório diário no Telegram, para acompanhar a estufa sem painel.

### Critérios de aceite

**Dado** o bot em produção
**Quando** um assinante envia `/status` ou `/tempo`
**Então** recebe o estado e a previsão
**E** o boletim sai 4 vezes por dia e o relatório às 08:00.
