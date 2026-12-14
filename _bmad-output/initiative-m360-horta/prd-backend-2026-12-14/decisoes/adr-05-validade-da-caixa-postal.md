---
title: "ADR-05 — Validade da caixa postal"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
---

# ADR-05 — Validade da caixa postal

## Status

**Proposto.** Decide: épico 5. Necessário antes da história 5.4 (caixa postal para nós que dormem).

## Context

Nó `[LP]` só escuta logo depois de transmitir (`smartSleep`). O comando espera na caixa postal até o nó falar (RF-CMD-09). A v1.3 dava validade de **24 h**. O Node-RED usa **30 min** desde 2026-12-14 (CB-13), porque um comando velho entregue tarde pode fazer mal.

Hoje os nós LP são sensores: o Nó 1 na M360-LP e o Nó 4. O que chega a eles é `set_interval`, `force_update`, `represent` e `debug_net`, nenhum de atuação. O Nó 4 acorda a cada 30 min por padrão; com o intervalo maior, a janela pode passar de 30 min. Na M360-LP, o ímã no reed força a janela na hora.

## Decision drivers

1. Comando de atuação velho nunca é entregue.
2. Um `set_interval` pedido de longe chega mesmo a um nó com intervalo longo.
3. Quem pediu sabe o que aconteceu.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **30 min para tudo (como o Node-RED)** | Seguro para atuação | `set_interval` a nó com intervalo > 30 min sempre expira |
| **24 h para tudo (v1.3)** | Chega a qualquer nó | Um "ligar" de atuador LP futuro seria entregue horas depois |
| **Por tipo: atuação 30 min; administrativo `max(24 h, 2 × intervalo)`** | Cada comando com a validade que faz sentido | Uma regra a mais |

## Decision

We will expirar comando **de atuação** na caixa postal em 30 min e comando **administrativo** em `max(24 h, 2 × intervalo do nó)`. As duas validades são configuráveis por instalação. [ASSUMPTION: proposta da análise reversa; não confirmada]

## Consequences

- Mais fácil: `set_interval` funciona com qualquer intervalo; atuação velha nunca chega.
- Mais difícil: a UI mostra a validade de cada item da caixa.
- Diferença de paridade esperada contra o Node-RED, registrada no catálogo (CB-13).

## Confirmation

Cenários 25 a 27 dos requisitos, mais um `set_interval` ao Nó 4 com intervalo de 60 min entregue no despertar seguinte.
