---
type: epic
title: "Histórico e vigilância confiáveis"
parent: initiative-m360-horta
covers: [R3, R7, R35, R36, R37, R38, R44, R46, R47]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: []
risk: medium
---

# Histórico e vigilância confiáveis

## Description

O técnico vê a rede inteira num painel novo, com histórico que sobrevive a reinícios, um critério único de online e offline, e backup. O backend roda ao lado do Node-RED, só lendo.

## Outcome

O técnico vê a rede inteira num painel novo, com histórico que sobrevive a reinícios, um critério único de online e offline, e backup. O backend roda ao lado do Node-RED, só lendo.

## Requirements

- R1 (parent R3): A plataforma exibe a umidade do solo de forma legível sem perder o valor bruto, que é o que o motor usa.
- R2 (parent R7): A plataforma integra a vazão em volume acumulado que sobrevive a reinícios, sem inventar consumo em lacunas, e atribui volume a cada rega.
- R3 (parent R35): A plataforma ingere todo o tráfego do gateway num log auditável, inclusive os eventos que hoje são descartados.
- R4 (parent R36): A lista de nós e sensores é montada a partir do que os nós anunciam, sem lista fixa no código.
- R5 (parent R37): Um critério único define se cada nó e o gateway estão online, e é o mesmo no painel, na API e nos alertas.
- R6 (parent R38): As leituras ficam guardadas sem limite inicial e consultáveis em janelas longas.
- R7 (parent R44): O painel mostra gráficos de 7 dias com zoom, mapa da rede, tabela de vigilância, log MQTT com exportação, regas em andamento e histórico, e a lista de comandos.
- R8 (parent R46): Uma API autenticada e documentada expõe leituras, comandos, regas e estado, com fluxo em tempo real.
- R9 (parent R47): Painel e API exigem autenticação.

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

- Open question: Q-10 (decisões D-01..03 e D-05..08) bloqueia a história 4.0/4.1 — dono: Marcelo.
