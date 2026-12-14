---
type: epic
title: "Placas M360 em campo"
parent: initiative-m360-horta
covers: [R1, R2, R8, R9, R10, R11, R12, R13, R14, R15, R17, R18, R19, R20, R21, R22, R23]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: []
status: in-progress
risk: high
---

# Placas M360 em campo

## Description

O técnico troca os protótipos por placas próprias e protegidas, que se mantêm com um ímã sem abrir a caixa. O critério de pronto é a SM-7: todos os itens de bancada aprovados antes de aposentar os protótipos. O primeiro corte usa o nRF24 pelo header legado das placas, e o LoRa vem num corte separado, que depende do destino do Nó 4 (PRD Q-16).

## Outcome

O técnico troca os protótipos por placas próprias e protegidas, que se mantêm com um ímã sem abrir a caixa. O critério de pronto é a SM-7: todos os itens de bancada aprovados antes de aposentar os protótipos. O primeiro corte usa o nRF24 pelo header legado das placas, e o LoRa vem num corte separado, que depende do destino do Nó 4 (PRD Q-16).

## Requirements

- R1 (parent R1): Cada canteiro tem um nó com seis sondas, em três distâncias e duas profundidades. O nó lê a cada ciclo e publica a leitura bruta de cada sonda quando o valor muda e, no mínimo, a cada 10 ciclos.
- R2 (parent R2): As sondas só recebem energia durante a leitura, para evitar eletrólise.
- R3 (parent R8): O nó atuador comanda até nove cargas: três solenóides, quatro peristálticas e duas bombas.
- R4 (parent R9): Entre solenóides e peristálticas, só uma fica ligada por vez. Ligar outra desliga a anterior, e o nó avisa o desligamento antes de confirmar a nova.
- R5 (parent R10): O próprio nó desliga cada solenóide e cada peristáltica ao atingir o tempo máximo ligado, mesmo sem gateway, rede ou plataforma. As bombas NFT (38 e 39) não têm limite, porque a hidroponia exige operação contínua.
- R6 (parent R11): Em reset, queda de energia ou falha, nenhuma carga liga sozinha.
- R7 (parent R12): Cada nó opera em um de quatro perfis: fonte fixa, bateria com sono, passivo (lê só sob comando) ou repetidor. O perfil é escolhido na configuração do nó.
- R8 (parent R13): Nós a bateria reportam a carga no child 255. Na M360-LP, abaixo de 3,0 V medidos com correção pelo bandgap, o nó para de transmitir e só dorme, em vez de entrar em laço de reset. O Nó 4 protótipo não tem esse corte.
- R9 (parent R14): As placas M360 aceitam LoRa 915 MHz ou nRF24, um rádio por placa, escolhido na compilação.
- R10 (parent R15): Um nó atuador pode operar como repetidor para cobrir propriedades maiores que o alcance direto.
- R11 (parent R17): O gateway faz a ponte entre o rádio e o broker MQTT da propriedade. Valida cada comando antes de transmiti-lo e publica o motivo de cada recusa.
- R12 (parent R18): Sem configuração válida, ou com o ímã encostado durante o boot, o gateway abre um ponto de acesso de configuração (`M360-Config`) com formulário de WiFi, broker, UF e CAR. Segurar o ímã desde o boot nunca apaga a configuração.
- R13 (parent R19): O gateway publica heartbeat periódico e eventos de nó descoberto, perdido e reconectado.
- R14 (parent R20): LEDs indicam o estado de WiFi e MQTT sem ferramenta.
- R15 (parent R21): No nó sensor, o ímã força leitura e envio imediatos de todos os sensores e acorda o nó se ele estiver dormindo.
- R16 (parent R22): No nó atuador, com a porta do quadro aberta, o ímã mantido 3 s na caixa da placa refaz a ligação com o gateway sem reiniciar o microcontrolador e sem mexer nos relés. O estado dos relés não é reenviado.
- R17 (parent R23): No gateway já em operação, nos primeiros 30 s depois do boot, afastar o ímã e mantê-lo 3 s restaura a configuração de fábrica e reinicia em modo de configuração. O botão "Restaurar padrões de fábrica" do portal faz o mesmo. Com MQTT conectado, o gateway publica `factory_reset` antes de apagar.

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

- Open question: Q-16 (destino do Nó 4 em LoRa) bloqueia a história 3.13 — dono: Marcelo.
