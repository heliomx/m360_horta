---
ticket: 2
type: feature
status: done
v6_key: "1-2-nos-de-solo-1-e-2"
---

# Plano mínimo (migrado de v6) — Nós de solo 1 e 2

> Registro de build individual (`1-2-nos-de-solo-1-e-2.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero seis sondas por canteiro, para ver a umidade em três distâncias e duas profundidades.

### Critérios de aceite

**Dado** os Nós 1 e 2 em fonte fixa
**Quando** o ciclo de leitura roda
**Então** cada sonda publica ADC bruto 0–1023 no child correspondente do inventário
**E** as sondas só recebem energia durante a varredura.
