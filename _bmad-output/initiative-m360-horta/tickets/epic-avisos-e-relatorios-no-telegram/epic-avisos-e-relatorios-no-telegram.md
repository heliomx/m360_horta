---
type: epic
title: "Avisos e relatórios no Telegram"
parent: initiative-m360-horta
covers: [R39, R40, R41, R42]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-irrigacao-duravel-a-b]
risk: medium
---

# Avisos e relatórios no Telegram

## Description

O técnico e o produtor recebem o que importa uma vez por evento e consultam a estufa pelo bot, agora servido pelo backend.

## Outcome

O técnico e o produtor recebem o que importa uma vez por evento e consultam a estufa pelo bot, agora servido pelo backend.

## Requirements

- R1 (parent R39): Alertas de rede, de comando e de rega chegam ao Telegram uma vez por transição, com tempo de espera contra repetição.
- R2 (parent R40): Um bot responde a consultas de status e de previsão do tempo e aceita novos assinantes por convite.
- R3 (parent R41): Um boletim meteorológico sai quatro vezes por dia, e um relatório diário às 08:00 compara as últimas 24 h com o dia anterior.
- R4 (parent R42): Toda notificação é registrada, e uma falha de envio não interrompe o fluxo que a originou.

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

- Waits on epic-irrigacao-duravel-a-b because: Avisos de rega e porta de notificação Telegram operacionais
