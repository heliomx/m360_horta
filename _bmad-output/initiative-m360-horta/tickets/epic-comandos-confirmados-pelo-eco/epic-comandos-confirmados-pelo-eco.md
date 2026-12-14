---
type: epic
title: "Comandos confirmados pelo eco"
parent: initiative-m360-horta
covers: [R24, R25, R26, R27, R28, R61, R43, R44, R46]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-historico-e-vigilancia-confiaveis]
risk: high
---

# Comandos confirmados pelo eco

## Description

O técnico comanda nós e bombas pelo painel novo e sabe, sem ambiguidade, se o nó aplicou o comando. Os canais do MUX ficam com o Node-RED até o épico 6.

## Outcome

O técnico comanda nós e bombas pelo painel novo e sabe, sem ambiguidade, se o nó aplicou o comando. Os canais do MUX ficam com o Node-RED até o épico 6.

## Requirements

- R1 (parent R24): Todo comando a um nó é um registro auditável com estado: pendente, enviado, confirmado, falhou, rejeitado ou expirado. O registro guarda a origem (usuário, regra ou reconciliador) e o horário de cada transição.
- R2 (parent R25): Uma atuação só é confirmada pelo **eco do próprio nó**, com o valor pedido. O ACK de transporte não confirma.
- R3 (parent R26): Sem eco, a plataforma tenta três vezes, marca a falha e alerta.
- R4 (parent R27): *(Novo; hoje a caixa postal guarda um comando por nó e sobrescreve.)* Comandos a nós que dormem esperam numa fila por nó e são entregues no próximo despertar, expirando em 24 h.
- R5 (parent R28): O técnico pode, à distância, mudar o intervalo de leitura, forçar leitura, pedir reapresentação e pedir diagnóstico de rede de qualquer nó.
- R6 (parent R61): A plataforma nunca tem dois comandos em voo para os canais do MUX do Nó 99, e um eco de desligamento não pedido (failsafe ou preempção) encerra a rega ativa daquele canal.
- R7 (parent R43): O painel tem botões por atuador cuja cor segue o estado real do comando, com confirmação nas peristálticas.
- R8 (parent R44): O painel mostra gráficos de 7 dias com zoom, mapa da rede, tabela de vigilância, log MQTT com exportação, regas em andamento e histórico, e a lista de comandos.
- R9 (parent R46): Uma API autenticada e documentada expõe leituras, comandos, regas e estado, com fluxo em tempo real.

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

- Waits on epic-historico-e-vigilancia-confiaveis because: Backend em operação com agendador durável, ingestão e registro de nós
