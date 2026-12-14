---
ticket: 2
type: feature
status: done
v6_key: "3-2-firmware-comum-da-m360-lp"
---

# Plano mínimo (migrado de v6) — Firmware comum da M360-LP

> Registro de build individual (`3-2-firmware-comum-da-m360-lp.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como desenvolvedor de firmware, quero um fonte único para a LP com configuração por nó, para criar um nó sem escrever C++.

### Critérios de aceite

**Dado** um `config/<nó>/nodeConfig.h` e um env
**Quando** compila `lp_01` ou `lp_02`
**Então** o nó tem os mesmos children do protótipo no inventário
**E** os drivers não usados ficam fora do binário.
