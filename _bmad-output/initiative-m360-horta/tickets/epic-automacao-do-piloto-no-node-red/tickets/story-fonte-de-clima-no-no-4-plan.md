---
ticket: 3
type: feature
status: done
v6_key: "2-3-fonte-de-clima-no-no-4"
---

# Plano mínimo (migrado de v6) — Fonte de clima no Nó 4

> Registro de build individual (`2-3-fonte-de-clima-no-no-4.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero o clima vindo do Nó 4, para que o motor continue funcionando quando o Nó 99 trocar para a ACT sem DHT.

### Critérios de aceite

**Dado** as abas Irrigação, IA Repórter e Telegram
**Quando** precisam de temperatura e umidade
**Então** leem os children 11/12 do Nó 4
**E** o `diff` do servidor com o repositório sai idêntico depois do deploy.
