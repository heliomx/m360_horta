---
ticket: 5
type: bugfix
status: in-review
v6_key: "3-5-failsafe-sobre-o-tempo-continuo-ligado"
---

# Plano mínimo (migrado de v6) — Failsafe sobre o tempo contínuo ligado (P0)

> Registro de build individual (`3-5-failsafe-sobre-o-tempo-continuo-ligado.md`) ausente no v6; este plano mínimo preserva o status `in-review` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md` (R5 / FR-10)

Como técnico, quero que ONs repetidos não estendam o tempo máximo ligado, para que o failsafe seja de fato a última barreira.

### Critérios de aceite

**Dado** uma solenóide ligada há 500 s, ou uma peristáltica ligada há 100 s
**Quando** chega outro ON para o mesmo child
**Então** o nó ecoa o estado sem rearmar o prazo, e a carga desliga aos 600 s (solenóide) ou 120 s (peristáltica) contados do primeiro ON
**E** um OFF seguido de ON começa um prazo novo
**E** a mudança vale para `nano_99reles` e `act_99`, está no inventário §7.3 e compila dentro do orçamento de RAM
**E** o firmware está gravado no Nó 99 em campo antes da história 5.6.
