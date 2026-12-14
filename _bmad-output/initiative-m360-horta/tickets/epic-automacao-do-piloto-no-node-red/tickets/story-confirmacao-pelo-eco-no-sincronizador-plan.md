---
ticket: 2
type: feature
status: done
v6_key: "2-2-confirmacao-pelo-eco-no-sincronizador"
---

# Plano mínimo (migrado de v6) — Confirmação pelo eco no Sincronizador

> Registro de build individual (`2-2-confirmacao-pelo-eco-no-sincronizador.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como técnico, quero que um comando só conte como confirmado com o eco do nó, para não ver verde com o relé desligado.

### Critérios de aceite

**Dado** um comando de atuação pendente
**Quando** chega só o ACK de transporte
**Então** o comando não é confirmado e o retry dispara
**E** só o eco com `ack=0`, `type=2` e payload igual confirma.
