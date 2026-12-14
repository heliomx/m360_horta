---
type: epic
title: "Automação do piloto no Node-RED"
parent: initiative-m360-horta
covers: [R25, R29, R30, R39, R40, R41]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: []
status: done
risk: medium
---

# Automação do piloto no Node-RED

## Description

O técnico e o produtor operam o experimento A × B pelo dashboard e pelo Telegram. Este épico registra o estado da E0; o backend o substitui nos épicos 4 a 8.

## Outcome

O técnico e o produtor operam o experimento A × B pelo dashboard e pelo Telegram. Este épico registra o estado da E0; o backend o substitui nos épicos 4 a 8.

## Requirements

- R1 (parent R25): Uma atuação só é confirmada pelo **eco do próprio nó**, com o valor pedido. O ACK de transporte não confirma.
- R2 (parent R29): O Canteiro A rega por horário fixo (07:00 e 17:00, 300 s), sem nenhuma inteligência. Se o A é suspenso em dia de chuva, como pede o protocolo de testes, é a Q-14.
- R3 (parent R30): O motor agroclimático avalia o Canteiro B a cada 5 minutos. As camadas são tempo mínimo entre regas, mediana dos sensores, travas de chuva, insolação e orvalho, lâmina estimada a partir do déficit do solo em ADC com um fator atmosférico, e duração mínima. Solo crítico se sobrepõe às travas: com mediana ≥ 700 a rega acontece mesmo com chuva prevista, e com mediana ≥ 650 insolação e orvalho não bloqueiam. Cada avaliação é registrada com as entradas e a camada que decidiu.
- R4 (parent R39): Alertas de rede, de comando e de rega chegam ao Telegram uma vez por transição, com tempo de espera contra repetição.
- R5 (parent R40): Um bot responde a consultas de status e de previsão do tempo e aceita novos assinantes por convite.
- R6 (parent R41): Um boletim meteorológico sai quatro vezes por dia, e um relatório diário às 08:00 compara as últimas 24 h com o dia anterior.

## Constraints

- Herda as restrições transversais de `_bmad-output/initiative-m360-horta/initiative-m360-horta.md` (P0 de segurança da atuação, AD-1..AD-23, NFR-1..NFR-15).

## Done when

- Todas as histórias planejadas em `tickets/tickets.toml` deste épico concluídas e verificadas conforme seus critérios de aceite originais.
- Contrato cruzado (`src/DRY/horta/inventario.md`, firmware, hardware e plataforma) sem divergências.

## References

- parent — _bmad-output/initiative-m360-horta/initiative-m360-horta.md, section Requirements
- prd — _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md, section 4
- architecture — _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md, full
