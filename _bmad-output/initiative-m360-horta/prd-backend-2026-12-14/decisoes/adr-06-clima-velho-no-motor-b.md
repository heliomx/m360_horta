---
title: "ADR-06 — Clima velho no motor do Canteiro B"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
---

# ADR-06 — Clima velho no motor do Canteiro B

## Status

**Proposto.** Decide: pesquisador (dono do protocolo do experimento). Necessário antes da história 6.4 (motor do B em modo sombra).

## Context

O motor do B usa temperatura e umidade do Nó 4 (`LOW_POWER`, 30 min) e a previsão da Open-Meteo (a cada 30 min). Quando um dos dois fica velho, há três comportamentos documentados:

| Fonte | Regra |
|---|---|
| Node-RED hoje (CB-29) | Dado com mais de 2 h vira neutro: clima 20 °C / 20 %, previsão vazia; o status avisa "dados velhos" |
| v1.3 e requisito FR-5 da iniciativa | Clima com mais de `max_age_s` (1 h) usa `temp_ext`/`hum_ext` da Open-Meteo e registra a origem; sem nenhum clima válido, as camadas que dependem dele são puladas e isso fica registrado; previsão com mais de 90 min é indisponível |
| Motor agroclimático (`docs/motor_agroclimatico_manejo360.md`) | Não trata dado velho |

O valor neutro entra no balanço hídrico como medição. 20 % de umidade a 20 °C dá VPD alto, e o fator atmosférico sobe sem motivo. Isso afeta a lâmina do B, que é a variável do experimento.

## Decision drivers

1. Nenhum número inventado entra na lâmina do B.
2. Cada avaliação diz de onde veio o clima (OKR-3, Excellent).
3. Uma falha do Nó 4 não para a rega do B por dias.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **Neutro 20/20 (como o Node-RED)** | Simples; rega continua | Número inventado na lâmina |
| **Reserva Open-Meteo, depois pular camadas (v1.3)** | Dado real de fora da estufa; origem registrada | O clima externo da Open-Meteo difere do Nó 4; precisa das duas idades |
| **Não regar sem clima válido** | Nada inventado | Falha do Nó 4 vira estresse hídrico (SM-C4) |

## Decision

We will seguir a v1.3: clima do Nó 4 até 1 h; depois a temperatura e a umidade externas da Open-Meteo até 90 min; sem nenhum dos dois, as camadas de clima são puladas. A origem de cada valor fica no `rationale` da avaliação. [ASSUMPTION: proposta; o pesquisador não confirmou]

## Consequences

- Mais fácil: auditoria de cada lâmina; o Índice não carrega número inventado.
- Mais difícil: na sombra da fase 5, as decisões divergem do Node-RED sempre que o Nó 4 atrasa; cada divergência é explicada pelo CB-29.
- Trabalho novo: alerta quando a reserva é usada por mais de N avaliações seguidas.

## Confirmation

Cenário 9 dos requisitos; na fase 5, contar as avaliações com origem `open_meteo` e `sem_clima` por dia.
