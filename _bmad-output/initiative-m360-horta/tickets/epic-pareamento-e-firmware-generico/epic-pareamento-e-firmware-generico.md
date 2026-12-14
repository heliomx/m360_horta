---
type: epic
title: "Pareamento e firmware genérico"
parent: initiative-m360-horta
covers: [R58, R59, R60]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-varias-propriedades-numa-plataforma]
risk: medium
---

# Pareamento e firmware genérico

## Description

O instalador põe um nó novo na rede sem gravar um env por nó, e o backend define identidade e perfil. Este épico sucede o spine de 2026-09-08, revisto no addendum do PRD §3, e depende de D-09 e da spec §15.

## Outcome

O instalador põe um nó novo na rede sem gravar um env por nó, e o backend define identidade e perfil. Este épico sucede o spine de 2026-09-08, revisto no addendum do PRD §3, e depende de D-09 e da spec §15.

## Requirements

- R1 (parent R58): Um nó novo entra na rede por pareamento guiado, numa janela aberta pelo portal ou pela plataforma, e recebe ID e perfil do backend.
- R2 (parent R59): O perfil do nó (sensores ativos, cadência) fica na memória do nó e é alterável à distância.
- R3 (parent R60): Um nó pode ser realocado por comando remoto, sem abrir a caixa.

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

- Waits on epic-varias-propriedades-numa-plataforma because: Plataforma multi-propriedade ativa
