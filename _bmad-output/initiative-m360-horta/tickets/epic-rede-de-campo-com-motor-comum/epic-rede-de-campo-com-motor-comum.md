---
type: epic
title: "Rede de campo com motor comum"
parent: initiative-m360-horta
covers: [R1, R2, R4, R6, R8, R9, R10, R11, R12, R14, R15, R17, R18, R19, R20, R28]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: []
status: done
risk: high
---

# Rede de campo com motor comum

## Description

O técnico tem uma rede de nós que mede solo, clima e vazão. A irrigação é acionada com segurança no próprio nó. A rede conversa com o broker por um gateway configurável em campo, e todo nó usa a lib M360-DRY.

## Outcome

O técnico tem uma rede de nós que mede solo, clima e vazão. A irrigação é acionada com segurança no próprio nó. A rede conversa com o broker por um gateway configurável em campo, e todo nó usa a lib M360-DRY.

## Requirements

- R1 (parent R1): Cada canteiro tem um nó com seis sondas, em três distâncias e duas profundidades. O nó lê a cada ciclo e publica a leitura bruta de cada sonda quando o valor muda e, no mínimo, a cada 10 ciclos.
- R2 (parent R2): As sondas só recebem energia durante a leitura, para evitar eletrólise.
- R3 (parent R4): Um nó a energia solar, instalado fora da estufa, mede temperatura e umidade do ar e temperatura do solo a cada 30 minutos. Ele é a **fonte de clima** do motor do B, do relatório diário e do `/status`.
- R4 (parent R6): O nó atuador mede a vazão da linha de irrigação.
- R5 (parent R8): O nó atuador comanda até nove cargas: três solenóides, quatro peristálticas e duas bombas.
- R6 (parent R9): Entre solenóides e peristálticas, só uma fica ligada por vez. Ligar outra desliga a anterior, e o nó avisa o desligamento antes de confirmar a nova.
- R7 (parent R10): O próprio nó desliga cada solenóide e cada peristáltica ao atingir o tempo máximo ligado, mesmo sem gateway, rede ou plataforma. As bombas NFT (38 e 39) não têm limite, porque a hidroponia exige operação contínua.
- R8 (parent R11): Em reset, queda de energia ou falha, nenhuma carga liga sozinha.
- R9 (parent R12): Cada nó opera em um de quatro perfis: fonte fixa, bateria com sono, passivo (lê só sob comando) ou repetidor. O perfil é escolhido na configuração do nó.
- R10 (parent R14): As placas M360 aceitam LoRa 915 MHz ou nRF24, um rádio por placa, escolhido na compilação.
- R11 (parent R15): Um nó atuador pode operar como repetidor para cobrir propriedades maiores que o alcance direto.
- R12 (parent R17): O gateway faz a ponte entre o rádio e o broker MQTT da propriedade. Valida cada comando antes de transmiti-lo e publica o motivo de cada recusa.
- R13 (parent R18): Sem configuração válida, ou com o ímã encostado durante o boot, o gateway abre um ponto de acesso de configuração (`M360-Config`) com formulário de WiFi, broker, UF e CAR. Segurar o ímã desde o boot nunca apaga a configuração.
- R14 (parent R19): O gateway publica heartbeat periódico e eventos de nó descoberto, perdido e reconectado.
- R15 (parent R20): LEDs indicam o estado de WiFi e MQTT sem ferramenta.
- R16 (parent R28): O técnico pode, à distância, mudar o intervalo de leitura, forçar leitura, pedir reapresentação e pedir diagnóstico de rede de qualquer nó.

## Constraints

- Herda as restrições transversais de `_bmad-output/initiative-m360-horta/initiative-m360-horta.md` (P0 de segurança da atuação, AD-1..AD-23, NFR-1..NFR-15).

## Done when

- Todas as histórias planejadas em `tickets/tickets.toml` deste épico concluídas e verificadas conforme seus critérios de aceite originais.
- Contrato cruzado (`src/DRY/horta/inventario.md`, firmware, hardware e plataforma) sem divergências.

## References

- parent — _bmad-output/initiative-m360-horta/initiative-m360-horta.md, section Requirements
- prd — _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md, section 4
- architecture — _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md, full
