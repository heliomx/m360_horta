---
type: initiative
title: "M360 Horta — Piloto de Irrigação Guiada por Dados e Plataforma Manejo360"
sources:
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/addendum.md
companions:
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
  - _bmad-output/initiative-m360-horta/implementation-readiness-report-2026-10-17/implementation-readiness-report-2026-10-17.md
  - _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
  - hardware/ARQUITETURA_FAMILIA.md
  - src/DRY/horta/inventario.md
status: in-progress
risk: high
---

# M360 Horta — Piloto de Irrigação Guiada por Dados e Plataforma Manejo360

## Description

Consolida o produto M360 Horta de ponta a ponta: rede de campo MySensors sobre a biblioteca `lib/M360-DRY`, família de placas próprias M360 (`RF`, `LP`, `ACT`, `GW`), substituição do Node-RED pelo backend auditável e durável (E2), preparação para múltiplas propriedades (E3) e futuro firmware genérico com pareamento remoto.

## Outcome

O técnico/pesquisador opera a estufa piloto em placas M360 confiáveis e backend auditável com atuação confirmada pelo eco, comprovando que a rega guiada por dados produz mais alface por litro de água (Índice Manejo360 > 1 sem perda de produção) e abrindo caminho para escalar a outras propriedades sem retrabalho de engenharia.

## Requirements

- R1 (FR-1): Cada canteiro tem um nó com seis sondas, em três distâncias e duas profundidades. O nó lê a cada ciclo e publica a leitura bruta de cada sonda quando o valor muda e, no mínimo, a cada 10 ciclos.
- R2 (FR-2): As sondas só recebem energia durante a leitura, para evitar eletrólise.
- R3 (FR-3): A plataforma exibe a umidade do solo de forma legível sem perder o valor bruto, que é o que o motor usa.
- R4 (FR-4): Um nó a energia solar, instalado fora da estufa, mede temperatura e umidade do ar e temperatura do solo a cada 30 minutos. Ele é a **fonte de clima** do motor do B, do relatório diário e do `/status`.
- R5 (FR-5): *(Novo; hoje o Node-RED cai em 20 °C e 20 % sem aviso.)* Sem leitura de clima recente (mais de 1 h), o motor usa a previsão meteorológica como reserva e registra que usou.
- R6 (FR-6): O nó atuador mede a vazão da linha de irrigação.
- R7 (FR-7): A plataforma integra a vazão em volume acumulado que sobrevive a reinícios, sem inventar consumo em lacunas, e atribui volume a cada rega.
- R8 (FR-8): O nó atuador comanda até nove cargas: três solenóides, quatro peristálticas e duas bombas.
- R9 (FR-9): Entre solenóides e peristálticas, só uma fica ligada por vez. Ligar outra desliga a anterior, e o nó avisa o desligamento antes de confirmar a nova.
- R10 (FR-10): O próprio nó desliga cada solenóide e cada peristáltica ao atingir o tempo máximo ligado, mesmo sem gateway, rede ou plataforma. As bombas NFT (38 e 39) não têm limite, porque a hidroponia exige operação contínua.
- R11 (FR-11): Em reset, queda de energia ou falha, nenhuma carga liga sozinha.
- R12 (FR-12): Cada nó opera em um de quatro perfis: fonte fixa, bateria com sono, passivo (lê só sob comando) ou repetidor. O perfil é escolhido na configuração do nó.
- R13 (FR-13): Nós a bateria reportam a carga no child 255. Na M360-LP, abaixo de 3,0 V medidos com correção pelo bandgap, o nó para de transmitir e só dorme, em vez de entrar em laço de reset. O Nó 4 protótipo não tem esse corte.
- R14 (FR-14): As placas M360 aceitam LoRa 915 MHz ou nRF24, um rádio por placa, escolhido na compilação.
- R15 (FR-15): Um nó atuador pode operar como repetidor para cobrir propriedades maiores que o alcance direto.
- R16 (FR-16): O isolamento de rádio entre propriedades vizinhas é feito por canal de frequência, um por propriedade, de uma grade fixa. *(Versão seguinte)*
- R17 (FR-17): O gateway faz a ponte entre o rádio e o broker MQTT da propriedade. Valida cada comando antes de transmiti-lo e publica o motivo de cada recusa.
- R18 (FR-18): Sem configuração válida, ou com o ímã encostado durante o boot, o gateway abre um ponto de acesso de configuração (`M360-Config`) com formulário de WiFi, broker, UF e CAR. Segurar o ímã desde o boot nunca apaga a configuração.
- R19 (FR-19): O gateway publica heartbeat periódico e eventos de nó descoberto, perdido e reconectado.
- R20 (FR-20): LEDs indicam o estado de WiFi e MQTT sem ferramenta.
- R21 (FR-21): No nó sensor, o ímã força leitura e envio imediatos de todos os sensores e acorda o nó se ele estiver dormindo.
- R22 (FR-22): No nó atuador, com a porta do quadro aberta, o ímã mantido 3 s na caixa da placa refaz a ligação com o gateway sem reiniciar o microcontrolador e sem mexer nos relés. O estado dos relés não é reenviado.
- R23 (FR-23): No gateway já em operação, nos primeiros 30 s depois do boot, afastar o ímã e mantê-lo 3 s restaura a configuração de fábrica e reinicia em modo de configuração. O botão "Restaurar padrões de fábrica" do portal faz o mesmo. Com MQTT conectado, o gateway publica `factory_reset` antes de apagar.
- R24 (FR-24): Todo comando a um nó é um registro auditável com estado: pendente, enviado, confirmado, falhou, rejeitado ou expirado. O registro guarda a origem (usuário, regra ou reconciliador) e o horário de cada transição.
- R25 (FR-25): Uma atuação só é confirmada pelo **eco do próprio nó**, com o valor pedido. O ACK de transporte não confirma.
- R26 (FR-26): Sem eco, a plataforma tenta três vezes, marca a falha e alerta.
- R27 (FR-27): *(Novo; hoje a caixa postal guarda um comando por nó e sobrescreve.)* Comandos a nós que dormem esperam numa fila por nó e são entregues no próximo despertar, expirando em 24 h.
- R28 (FR-28): O técnico pode, à distância, mudar o intervalo de leitura, forçar leitura, pedir reapresentação e pedir diagnóstico de rede de qualquer nó.
- R29 (FR-29): O Canteiro A rega por horário fixo (07:00 e 17:00, 300 s), sem nenhuma inteligência. Se o A é suspenso em dia de chuva, como pede o protocolo de testes, é a Q-14.
- R30 (FR-30): O motor agroclimático avalia o Canteiro B a cada 5 minutos. As camadas são tempo mínimo entre regas, mediana dos sensores, travas de chuva, insolação e orvalho, lâmina estimada a partir do déficit do solo em ADC com um fator atmosférico, e duração mínima. Solo crítico se sobrepõe às travas: com mediana ≥ 700 a rega acontece mesmo com chuva prevista, e com mediana ≥ 650 insolação e orvalho não bloqueiam. Cada avaliação é registrada com as entradas e a camada que decidiu.
- R31 (FR-31): O desligamento de toda rega é agendado de forma durável e acontece mesmo se a plataforma reiniciar no meio.
- R32 (FR-32): A duração de qualquer rega fica abaixo do failsafe do nó, e um reconciliador desliga o que o agendador perder.
- R33 (FR-33): A rega manual passa pelo mesmo caminho da automática: registro, limite, desligamento durável e aviso.
- R34 (FR-34): As regras de cada canteiro podem ser ligadas e desligadas sem reimplantar, e um canteiro nunca é comandado por dois sistemas ao mesmo tempo.
- R35 (FR-35): A plataforma ingere todo o tráfego do gateway num log auditável, inclusive os eventos que hoje são descartados.
- R36 (FR-36): A lista de nós e sensores é montada a partir do que os nós anunciam, sem lista fixa no código.
- R37 (FR-37): Um critério único define se cada nó e o gateway estão online, e é o mesmo no painel, na API e nos alertas.
- R38 (FR-38): As leituras ficam guardadas sem limite inicial e consultáveis em janelas longas.
- R39 (FR-39): Alertas de rede, de comando e de rega chegam ao Telegram uma vez por transição, com tempo de espera contra repetição.
- R40 (FR-40): Um bot responde a consultas de status e de previsão do tempo e aceita novos assinantes por convite.
- R41 (FR-41): Um boletim meteorológico sai quatro vezes por dia, e um relatório diário às 08:00 compara as últimas 24 h com o dia anterior.
- R42 (FR-42): Toda notificação é registrada, e uma falha de envio não interrompe o fluxo que a originou.
- R43 (FR-43): O painel tem botões por atuador cuja cor segue o estado real do comando, com confirmação nas peristálticas.
- R44 (FR-44): O painel mostra gráficos de 7 dias com zoom, mapa da rede, tabela de vigilância, log MQTT com exportação, regas em andamento e histórico, e a lista de comandos.
- R45 (FR-45): Os parâmetros do motor e das regras são editáveis no painel, com trilha de quem alterou o quê.
- R46 (FR-46): Uma API autenticada e documentada expõe leituras, comandos, regas e estado, com fluxo em tempo real.
- R47 (FR-47): Painel e API exigem autenticação.
- R48 (FR-48): A plataforma totaliza litros por canteiro por dia e por ciclo, a partir do volume atribuído a cada rega.
- R49 (FR-49): O pesquisador registra o ciclo (datas de transplante e colheita), as perdas semanais, e na colheita a massa fresca por canteiro e por variedade, o peso médio de 10 cabeças por variedade e a nota visual de 1 a 5. A plataforma calcula a eficiência hídrica (kg/L) de cada canteiro, o Índice Manejo360 e a economia de água em %.
- R50 (FR-50): Os dados do experimento (leituras, regas, volumes, avaliações do motor) podem ser exportados.
- R51 (FR-51): Uma instância da plataforma atende várias propriedades com isolamento total de nós, comandos, regras e alertas.
- R52 (FR-52): Tráfego de um gateway desconhecido cria uma instalação pendente, que ingere dados mas não comanda nem alerta até ser confirmada.
- R53 (FR-53): A instalação passa pelos estados pendente, comissionando, ativa e suspensa; o gateway de uma instalação pode ser marcado como resetado. As regras só rodam em ativa, depois de um checklist com evidência por item.
- R54 (FR-54): Cada instalação tem credencial MQTT própria restrita ao seu prefixo, além de coordenadas, fuso, assinantes do Telegram e canal de rádio próprios.
- R55 (FR-55): O gateway aceita o canal de rádio no portal e o informa no heartbeat. Os nós trocam de canal por comando, confirmando antes de trocar.
- R56 (FR-56): O portal do gateway exige autenticação [PREMISSA P-6].
- R57 (FR-57): Há papéis por instalação: o operador vê e comanda só as propriedades dele [PREMISSA P-10].
- R58 (FR-58): Um nó novo entra na rede por pareamento guiado, numa janela aberta pelo portal ou pela plataforma, e recebe ID e perfil do backend.
- R59 (FR-59): O perfil do nó (sensores ativos, cadência) fica na memória do nó e é alterável à distância.
- R60 (FR-60): Um nó pode ser realocado por comando remoto, sem abrir a caixa.
- R61 (FR-61): A plataforma nunca tem dois comandos em voo para os canais do MUX do Nó 99, e um eco de desligamento não pedido (failsafe ou preempção) encerra a rega ativa daquele canal.

## Constraints

- **Prioridade P0 (segurança da atuação):** FR-9, FR-10, FR-11, FR-25, FR-31, FR-32 e FR-34 nunca podem regredir.
- **Durabilidade e persistência (NFR-1, NFR-2, AD-7):** nenhuma ação futura vive só em memória; reiniciar não altera contadores nem estado.
- **Contrato único (AD-1):** mudança de child, failsafe, grupo ou janela de despertar atualiza firmware, `src/DRY/horta/inventario.md` e configuração do backend na mesma entrega.
- **Failsafe no nó (AD-2):** conta a partir do primeiro ON (600 s solenóides, 120 s peristálticas); precisa estar gravado no Nó 99 antes de o backend comandar atuadores (história 5.6).
- **Confirmação real (AD-3) e posse única (AD-6):** só o eco de aplicação confirma; cada grupo físico tem um único dono por vez; nenhum estado bloqueia OFF (AD-22).
- **Hardware e RAM (NFR-12, NFR-13):** ≥ 512 B de RAM livre em `act_99` e `nano_99reles`; interrupção de vazão nunca bloqueada; 915 MHz no Brasil (868 MHz proibido); 5,0 V travados no quadro; USB e borne nunca juntos; FTDI sem VCC.
- **Segurança e fuso (NFR-4, NFR-7, NFR-8):** segredos fora do repositório e obrigatórios no start; UTC persistido e exibição/agenda em Brasília; `retain` proibido em `in/#`.

## Done when

- **SM-1:** Índice Manejo360 > 1 (acima do limiar de conclusão Q-2) ao fim de um ciclo congelado de alface, sem perda de produção no Canteiro B (SM-C1).
- **SM-2 / SM-3 / SM-4:** comandos confirmados pelo eco ≥ 99 % (20/20 no corte da fase 3), 0 regas com desligamento perdido ou duplicado e 288 avaliações/dia do motor B.
- **SM-5 / SM-6:** disponibilidade do gateway ≥ 99 % no mês e 14 dias seguidos atendendo SM-2, SM-3 e SM-4 após o desligamento do Node-RED.
- **SM-7:** 100 % dos itens de bancada das placas M360 (`hardware/ARQUITETURA_FAMILIA.md` §9) aprovados antes de aposentar os protótipos.

## Boundaries

- Non-goal: operação local sem internet (sem internet, motor B para e failsafe protege).
- Non-goal: gatilho em kPa ou calibração volumétrica (decisão em ADC bruto 0–1023).
- Non-goal: RS485/Modbus, sensores ZTS/pH/oxigênio, gateway compartilhado entre propriedades (Multi-CAR), LoRaWAN no gateway, ESP8266/ESP32 em nós de campo, OTA por rádio e app móvel nativo.
- Non-goal: regras automáticas para hidroponia NFT e Canteiro C (permanecem apenas manuais).

## References

- prd — _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md, sections 1-9
- prd — _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/addendum.md, full
- architecture — _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md, full
- readiness — _bmad-output/initiative-m360-horta/implementation-readiness-report-2026-10-17/implementation-readiness-report-2026-10-17.md, full
- companion — _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md, full (substitui docs/especificacao-backend-m360.md v1.3)
- companion — _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend-requisitos.md, v2.0
- companion — hardware/ARQUITETURA_FAMILIA.md, full
- companion — src/DRY/horta/inventario.md, full

## Notes

- Open question: Q-10 (decisões D-01..03 e D-05..08 da spec do backend) bloqueia a fase 0 de E2 (história 4.0) — dono: Marcelo.
- Open question: Q-16 (como o Nó 4 entra na rede LoRa) bloqueia o corte para LoRa (história 3.13) — dono: Marcelo.
- Open question: Q-7 (consulta ANATEL para LoRa BW125) bloqueia o pedido de RFM95W em volume — dono: Marcelo.
- Open question: Q-2, Q-8, Q-13, Q-14, Q-15 (limiar do Índice, LGPD, área do canteiro, chuva no Canteiro A, calibração de vazão) — dono: Marcelo.
