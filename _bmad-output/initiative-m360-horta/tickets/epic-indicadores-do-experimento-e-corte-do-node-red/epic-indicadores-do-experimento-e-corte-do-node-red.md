---
type: epic
title: "Indicadores do experimento e corte do Node-RED"
parent: initiative-m360-horta
covers: [R48, R49, R50]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-avisos-e-relatorios-no-telegram]
risk: high
---

# Indicadores do experimento e corte do Node-RED

## Description

O pesquisador tira o Índice Manejo360 da plataforma, e a estufa passa a depender só do backend.

## Outcome

O pesquisador tira o Índice Manejo360 da plataforma, e a estufa passa a depender só do backend.

## Requirements

- R1 (parent R48): A plataforma totaliza litros por canteiro por dia e por ciclo, a partir do volume atribuído a cada rega.
- R2 (parent R49): O pesquisador registra o ciclo (datas de transplante e colheita), as perdas semanais, e na colheita a massa fresca por canteiro e por variedade, o peso médio de 10 cabeças por variedade e a nota visual de 1 a 5. A plataforma calcula a eficiência hídrica (kg/L) de cada canteiro, o Índice Manejo360 e a economia de água em %.
- R3 (parent R50): Os dados do experimento (leituras, regas, volumes, avaliações do motor) podem ser exportados.

## Constraints

- Herda as restrições transversais de `_bmad-output/initiative-m360-horta/initiative-m360-horta.md` (P0 de segurança da atuação, AD-1..AD-23, NFR-1..NFR-15).

## Done when

- Todas as histórias planejadas em `tickets/tickets.toml` deste épico concluídas e verificadas conforme seus critérios de aceite originais.
- Contrato cruzado (`src/DRY/horta/inventario.md`, firmware, hardware e plataforma) sem divergências.

## References

- parent — _bmad-output/initiative-m360-horta/initiative-m360-horta.md, section Requirements
- prd — _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md, section 4
- architecture — _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md, full

## Notes

- Waits on epic-avisos-e-relatorios-no-telegram because: Alertas e relatórios no Telegram migrados para o backend
