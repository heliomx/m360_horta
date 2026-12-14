---
ticket: 6
type: feature
status: done
v6_key: "1-6-diagnostico-do-enlace-de-radio"
---

# Plano mínimo (migrado de v6) — Diagnóstico do enlace de rádio

> Registro de build individual (`1-6-diagnostico-do-enlace-de-radio.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero distinguir falha de transmissor de falha de receptor, para não caçar defeito no firmware errado.

### Critérios de aceite

**Dado** o env `nano_99reles_diag`
**Quando** ele roda com o gateway
**Então** o nó registra uptime, RAM livre e sonda de TX
**E** o canal 76 entrega 38/38 com o rádio do gateway em bom estado.
