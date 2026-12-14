---
ticket: 1
type: feature
status: done
v6_key: "1-1-lib-m360-dry-como-motor-unico"
---

# Plano mínimo (migrado de v6) — Lib M360-DRY como motor único

> Registro de build individual (`1-1-lib-m360-dry-como-motor-unico.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como desenvolvedor de firmware, quero um motor comum de ciclo de vida, para criar um nó declarando só seus sensores e drivers.

### Critérios de aceite

**Dado** um nó com `NODE_ITEMS[]` e callbacks `onRead`/`onWrite`
**Quando** ele compila com a lib M360-DRY 2.2.0
**Então** o nó apresenta seus children, lê, envia por mudança ou a cada 10 ciclos e trata intervalo, `FORCE_UPDATE`, `REPRESENT` e `DEBUG_NET`
**E** `pio check -e check_m360_dry` sai sem defeitos.
