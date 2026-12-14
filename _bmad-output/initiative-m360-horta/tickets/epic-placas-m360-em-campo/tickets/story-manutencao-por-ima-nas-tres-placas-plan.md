---
ticket: 4
type: feature
status: done
v6_key: "3-4-manutencao-por-ima-nas-tres-placas"
---

# Plano mínimo (migrado de v6) — Manutenção por ímã nas três placas

> Registro de build individual (`3-4-manutencao-por-ima-nas-tres-placas.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como instalador, quero ímã para leitura forçada, repareamento e factory reset, para manter sem abrir a caixa.

### Critérios de aceite

**Dado** o firmware de 2026-10-17
**Quando** o ímã é aplicado na LP, mantido 3 s na ACT, ou afastado e mantido 3 s no GW nos primeiros 30 s
**Então** a LP envia tudo, a ACT refaz a ligação sem mexer nos relés, e o GW publica `factory_reset`, apaga a configuração e sobe em AP
**E** o botão do portal tem o mesmo efeito no GW.
