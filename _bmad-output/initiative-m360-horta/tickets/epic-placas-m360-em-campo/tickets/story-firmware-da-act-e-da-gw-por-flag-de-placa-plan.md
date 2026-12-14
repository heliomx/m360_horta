---
ticket: 3
type: feature
status: done
v6_key: "3-3-firmware-da-act-e-da-gw"
---

# Plano mínimo (migrado de v6) — Firmware da ACT e da GW por flag de placa

> Registro de build individual (`3-3-firmware-da-act-e-da-gw.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como desenvolvedor de firmware, quero ACT e GW servidas pelo mesmo fonte do protótipo, para não manter dois firmwares.

### Critérios de aceite

**Dado** `NODE99_BOARD_ACT` e `M360_BOARD_GW`
**Quando** compilam `act_99` e `d1_mini_gw`
**Então** a pinagem confere com a netlist exportada
**E** `nano_99reles` e `d1_mini_gateway` compilam idênticos ao que estava antes.
