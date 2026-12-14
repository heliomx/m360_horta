---
ticket: 4
type: feature
status: done
v6_key: "1-4-no-99-atuador-com-failsafe"
---

# Plano mínimo (migrado de v6) — Nó 99 atuador com failsafe

> Registro de build individual (`1-4-no-99-atuador-com-failsafe.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero um atuador que nunca deixe uma carga ligada esquecida, para regar sem medo de alagar.

### Critérios de aceite

**Dado** o Nó 99 com 7 canais no MUX e 2 bombas
**Quando** um canal é ligado com outro já ativo
**Então** o anterior é desligado e ecoado antes do eco do novo
**E** um único ON desliga sozinho em 600 s nas solenóides e em 120 s nas peristálticas, sem gateway
**E** a vazão é lida por interrupção e publicada em L/min.
