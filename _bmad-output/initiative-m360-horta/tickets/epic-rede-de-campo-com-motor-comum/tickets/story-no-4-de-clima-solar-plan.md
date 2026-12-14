---
ticket: 3
type: feature
status: done
v6_key: "1-3-no-4-de-clima-solar"
---

# Plano mínimo (migrado de v6) — Nó 4 de clima solar

> Registro de build individual (`1-3-no-4-de-clima-solar.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero um nó solar de clima, para alimentar o motor do B, o relatório e o `/status`.

### Critérios de aceite

**Dado** o Nó 4 em `LOW_POWER`
**Quando** ele acorda a cada 30 minutos
**Então** publica temperatura e umidade do ar (11/12), temperatura do solo e bateria (255).
