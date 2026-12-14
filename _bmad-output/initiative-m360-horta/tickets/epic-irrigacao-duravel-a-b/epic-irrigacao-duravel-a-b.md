---
type: epic
title: "Irrigação durável A × B"
parent: initiative-m360-horta
covers: [R5, R7, R29, R30, R31, R32, R33, R34, R39, R43, R45, R61]
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
after: [epic-comandos-confirmados-pelo-eco]
risk: high
---

# Irrigação durável A × B

## Description

O pesquisador tem as duas parcelas regando sozinhas, com cada rega registrada e avisada, e com desligamento garantido mesmo com o servidor caindo. Cada decisão do motor fica explicada. Tudo é construído no simulador e em modo sombra, e o `mux99` muda de dono numa história só, a 6.6.

## Outcome

O pesquisador tem as duas parcelas regando sozinhas, com cada rega registrada e avisada, e com desligamento garantido mesmo com o servidor caindo. Cada decisão do motor fica explicada. Tudo é construído no simulador e em modo sombra, e o `mux99` muda de dono numa história só, a 6.6.

## Requirements

- R1 (parent R5): *(Novo; hoje o Node-RED cai em 20 °C e 20 % sem aviso.)* Sem leitura de clima recente (mais de 1 h), o motor usa a previsão meteorológica como reserva e registra que usou.
- R2 (parent R7): A plataforma integra a vazão em volume acumulado que sobrevive a reinícios, sem inventar consumo em lacunas, e atribui volume a cada rega.
- R3 (parent R29): O Canteiro A rega por horário fixo (07:00 e 17:00, 300 s), sem nenhuma inteligência. Se o A é suspenso em dia de chuva, como pede o protocolo de testes, é a Q-14.
- R4 (parent R30): O motor agroclimático avalia o Canteiro B a cada 5 minutos. As camadas são tempo mínimo entre regas, mediana dos sensores, travas de chuva, insolação e orvalho, lâmina estimada a partir do déficit do solo em ADC com um fator atmosférico, e duração mínima. Solo crítico se sobrepõe às travas: com mediana ≥ 700 a rega acontece mesmo com chuva prevista, e com mediana ≥ 650 insolação e orvalho não bloqueiam. Cada avaliação é registrada com as entradas e a camada que decidiu.
- R5 (parent R31): O desligamento de toda rega é agendado de forma durável e acontece mesmo se a plataforma reiniciar no meio.
- R6 (parent R32): A duração de qualquer rega fica abaixo do failsafe do nó, e um reconciliador desliga o que o agendador perder.
- R7 (parent R33): A rega manual passa pelo mesmo caminho da automática: registro, limite, desligamento durável e aviso.
- R8 (parent R34): As regras de cada canteiro podem ser ligadas e desligadas sem reimplantar, e um canteiro nunca é comandado por dois sistemas ao mesmo tempo.
- R9 (parent R39): Alertas de rede, de comando e de rega chegam ao Telegram uma vez por transição, com tempo de espera contra repetição.
- R10 (parent R43): O painel tem botões por atuador cuja cor segue o estado real do comando, com confirmação nas peristálticas.
- R11 (parent R45): Os parâmetros do motor e das regras são editáveis no painel, com trilha de quem alterou o quê.
- R12 (parent R61): A plataforma nunca tem dois comandos em voo para os canais do MUX do Nó 99, e um eco de desligamento não pedido (failsafe ou preempção) encerra a rega ativa daquele canal.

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

- Waits on epic-comandos-confirmados-pelo-eco because: Despachante com confirmação pelo eco e serialização do MUX
