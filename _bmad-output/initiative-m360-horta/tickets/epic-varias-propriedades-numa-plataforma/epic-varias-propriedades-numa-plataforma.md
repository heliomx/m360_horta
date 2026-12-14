---
type: epic
title: "Várias propriedades numa plataforma"
parent: initiative-m360-horta
covers: [R16, R51, R52, R53, R54, R57]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-radio-por-propriedade-e-gateway-seguro, epic-indicadores-do-experimento-e-corte-do-node-red]
risk: medium
---

# Várias propriedades numa plataforma

## Description

O administrador leva uma propriedade nova do gateway ligado às regras habilitadas sem editar arquivo nem recompilar, com isolamento total entre propriedades.

## Outcome

O administrador leva uma propriedade nova do gateway ligado às regras habilitadas sem editar arquivo nem recompilar, com isolamento total entre propriedades.

## Requirements

- R1 (parent R16): O isolamento de rádio entre propriedades vizinhas é feito por canal de frequência, um por propriedade, de uma grade fixa. *(Versão seguinte)*
- R2 (parent R51): Uma instância da plataforma atende várias propriedades com isolamento total de nós, comandos, regras e alertas.
- R3 (parent R52): Tráfego de um gateway desconhecido cria uma instalação pendente, que ingere dados mas não comanda nem alerta até ser confirmada.
- R4 (parent R53): A instalação passa pelos estados pendente, comissionando, ativa e suspensa; o gateway de uma instalação pode ser marcado como resetado. As regras só rodam em ativa, depois de um checklist com evidência por item.
- R5 (parent R54): Cada instalação tem credencial MQTT própria restrita ao seu prefixo, além de coordenadas, fuso, assinantes do Telegram e canal de rádio próprios.
- R6 (parent R57): Há papéis por instalação: o operador vê e comanda só as propriedades dele [PREMISSA P-10].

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

- Waits on epic-radio-por-propriedade-e-gateway-seguro because: Rádio por propriedade e gateway seguro sem prefixo de produção de fábrica
- Waits on epic-indicadores-do-experimento-e-corte-do-node-red because: Backend E2 completo e corte do Node-RED concluído
