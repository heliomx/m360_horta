---
ticket: 1
type: feature
status: done
v6_key: "3-1-projeto-das-quatro-placas"
---

# Plano mínimo (migrado de v6) — Projeto das quatro placas

> Registro de build individual (`3-1-projeto-das-quatro-placas.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero esquemático, placa e arquivos de fabricação de RF, LP, ACT e GW, para encomendar a montagem.

### Critérios de aceite

**Dado** os projetos em `hardware/`
**Quando** rodam ERC e DRC com o `kicad-cli`
**Então** saem com zero violações
**E** BOM e posição JLCPCB estão gerados.
