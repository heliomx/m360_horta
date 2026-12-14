---
type: epic
title: "Rádio por propriedade e gateway seguro"
parent: initiative-m360-horta
covers: [R16, R55, R56]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-placas-m360-em-campo]
risk: high
---

# Rádio por propriedade e gateway seguro

## Description

O instalador configura o canal de rádio e protege o gateway no próprio portal. Os nós acompanham a troca de canal sem regravação, e um gateway novo nunca se passa por outro. Vem antes da plataforma multi-propriedade porque ela depende disso.

## Outcome

O instalador configura o canal de rádio e protege o gateway no próprio portal. Os nós acompanham a troca de canal sem regravação, e um gateway novo nunca se passa por outro. Vem antes da plataforma multi-propriedade porque ela depende disso.

## Requirements

- R1 (parent R16): O isolamento de rádio entre propriedades vizinhas é feito por canal de frequência, um por propriedade, de uma grade fixa. *(Versão seguinte)*
- R2 (parent R55): O gateway aceita o canal de rádio no portal e o informa no heartbeat. Os nós trocam de canal por comando, confirmando antes de trocar.
- R3 (parent R56): O portal do gateway exige autenticação [PREMISSA P-6].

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

- Waits on epic-placas-m360-em-campo because: Estufa em LoRa (história 3.13) e placas M360 em campo
