---
title: "Catálogo de comportamentos do Node-RED — análise reversa para o backend"
type: prd-companion
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
sources:
  - src/DRY/horta/nodered/flows.json (commit 6770774, 7 abas, 164 nós, 49 function nodes)
  - src/DRY/horta/nodered/tools/test_ack_tab.mjs, test_irrigacao_tab.mjs, test_mqtt_telegram_ia.mjs (53 testes)
  - src/DRY/horta/inventario.md
  - lib/M360-DRY (M360Node, M360Registry, M360Translator)
  - CLAUDE.md (Armadilhas Críticas)
---

# Catálogo de comportamentos do Node-RED

## Table of Contents

- [Como ler](#como-ler) — colunas, destinos, de onde vem cada linha
- [Ingestão e registro de nós](#ingestão-e-registro-de-nós) — CB-01 a CB-08
- [Comandos, fila e caixa postal](#comandos-fila-e-caixa-postal) — CB-09 a CB-15
- [Vigilância e alertas de rede](#vigilância-e-alertas-de-rede) — CB-16 a CB-21
- [Irrigação](#irrigação) — CB-22 a CB-33
- [Painel manual e comandos administrativos](#painel-manual-e-comandos-administrativos) — CB-34 a CB-40
- [Telegram, boletim e relatório diário](#telegram-boletim-e-relatório-diário) — CB-41 a CB-50
- [Infraestrutura do Node-RED](#infraestrutura-do-node-red) — CB-51 a CB-53
- [Defeitos que o backend não pode herdar](#defeitos-que-o-backend-não-pode-herdar)
- [Estado guardado no contexto do Node-RED](#estado-guardado-no-contexto-do-node-red) — o que a migração de dados leva
- [Open questions](#open-questions)

## Como ler

Este catálogo é a análise reversa do `flows.json` em produção. Cada linha é uma regra que hoje só existe no código de um function node. A coluna **Por quê** liga a regra à limitação de firmware, hardware ou protocolo que a exige. Quem implementar o backend lê a linha, não o `flows.json`.

| Coluna | Significado |
|---|---|
| **Nó do Node-RED** | Aba · function node onde a regra mora hoje |
| **Por quê** | Restrição que obriga a regra. `FW` = firmware, `HW` = hardware, `MYS` = MySensors 2.3.2, `GW` = gateway, `EXT` = serviço externo |
| **Destino** | **Preservar**: o backend faz igual. **Corrigir**: o backend faz o que o Node-RED deveria fazer. **Abandonar**: limitação do Node-RED, sem lugar no backend |
| **Requisito** | Onde a regra está em [`PRD-Backend-requisitos.md`](PRD-Backend-requisitos.md) |
| **Prova** | Teste que prova o comportamento hoje (`src/DRY/horta/nodered/tools/`). `—` = sem teste automatizado |

Abreviações de teste: `ACK` = `test_ack_tab.mjs`, `IRR` = `test_irrigacao_tab.mjs`, `MTI` = `test_mqtt_telegram_ia.mjs`.

## Ingestão e registro de nós

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-01 — Instalação vem do tópico** | `gwUf`, `gwCar` e `gwPrefix` saem do próprio tópico e acompanham a mensagem até o fim. Nó é `"<CAR>:<nodeId>"` em todo estado | ACK · Decodificador Nativo, Mapeia nós | Um gateway por propriedade; `nodeId` 1–254 recomeça em cada rede (`inventario.md` §1.2) | Preservar | RF-ING-09, RF-REG-13 | ACK |
| **CB-02 — Dois formatos de entrada** | Aceita nativo (≥ 9 segmentos) e envelope JSON em `{prefixo}/out`. Segmento não numérico descarta a mensagem | ACK · Decodificador Nativo | `M360_NATIVE_MQTT=1` em todos os gateways; o modo JSON ainda compila | Preservar; contar o descarte em métrica | RF-ING-01/02 | — |
| **CB-03 — ACK de transporte não é dado** | `ack = 1` vira `direction: 'transport_ack'` e não grava valor, `lastSeen` nem nó novo | ACK · Decodificador, Mapeia nós | GW: `publishTransportAck()` fabrica o ACK quando o próximo salto responde; com repetidor pode vir dele | Preservar | RF-ING-03, RF-CMD-04 | ACK |
| **CB-04 — Tabela de children pela apresentação** | Zera children só em `command 0`, child 255, `type 17/18`. Não zera em `type 30` | ACK · Mapeia nós | MYS: a versão da lib (`type 30`) chega depois dos children; zerar ali apaga o que acabou de chegar | Preservar | RF-REG-02/03 | — |
| **CB-05 — Poda adiada** | `REPRESENT` ou apresentação marca poda; valores órfãos só saem na primeira leitura seguinte; 253–255 e estado de atuador ficam | ACK · Mapeia nós | FW: atuador não responde a `C_REQ`; o estado do relé apagado só voltaria no próximo comando | Preservar | RF-REG-04/05 | — |
| **CB-06 — Mensagens internas** | `type 0` bateria %, `11` sketch, `12` versão, `22` heartbeat; child 254 = intervalo, 255 = tensão | ACK · Mapeia nós | AD-11: children reservados da lib | Preservar | RF-REG-06 | — |
| **CB-07 — Timeout por nó** | `base = intervalo × 60 × (10 se [ON]/[REP])`, `max(base, cycle)`, `+ max(120, 50 %)`; padrão 450 s; `cycle` = média 0,7/0,3 de lacunas > 15 s | ACK · Mapeia nós | FW: `staleForced` reenvia sensor sem variação só a cada 10 ciclos; nó `[ON]` fica ~11 min em silêncio legítimo | Preservar, com o filtro de acordada fora do ciclo da v1.3 (RF-REG-08) | RF-REG-08/09 | — |
| **CB-08 — Perfil só pelo sufixo** | Nó é `LP` só se o `sketch_name` tem `[LP]`. Sem sketch, vai pela fila normal | ACK · Sincronizador | Pela média de cadência, o Nó 99 (1 min) virava LP e todo comando de relé ia para a caixa postal, sem confirmação | Preservar; remover o fallback por cadência da v1.3 | RF-REG-07 | ACK |

## Comandos, fila e caixa postal

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-09 — Sem gateway padrão** | Comando sem `gwCar`, ou para gateway que ainda não publicou, é recusado com motivo | ACK · Sincronizador | Os `nodeId` se repetem: um palpite aciona relé de outra propriedade | Preservar | RF-CMD-15 | ACK |
| **CB-10 — Um relé em voo por gateway** | Fila de ACK por gateway; só comando de relé (`C_SET`/`V_STATUS`) entra nela | ACK · Sincronizador | Serializa o `mux99` de forma grosseira; uma rede lenta não atrasa a outra | Corrigir: fila por nó ([ADR-04](decisoes/adr-04-serializacao-de-comandos.md)) | RF-CMD-08 | ACK |
| **CB-11 — Critério de confirmação** | Confirma só eco da fila do mesmo gateway: mesmo nó, mesmo child (ou alvo 255), `command 1`, `type 2`, `ack 0`, payload igual | ACK · Sincronizador | AD-3; `type 2` filtra o clima do Nó 99 no Nano (`command 1` a cada minuto); payload filtra o eco do failsafe | Preservar | RF-CMD-04 | ACK |
| **CB-12 — Nó 255** | `REPRESENT` para 255 vira unicast para cada nó do gateway, 500 ms entre eles, **sem** os `[LP]`; qualquer outro comando a 255 é recusado; IDs fora de 0..255 recusados | ACK · Sincronizador | MYS: broadcast `C_SET` falha no nRF24 e no LoRa ninguém responde; `presentNode()` só roda para mensagem endereçada ao nó | Preservar, mas LP recebe pela caixa postal (o Node-RED pula) | RF-CMD-14, RF-UI-02 | ACK |
| **CB-13 — Caixa postal por nó** | Lista por nó; mesmo child: o anterior sai com aviso; validade 30 min; só leitura `sensor` libera; relé liberado passa pela fila de ACK | ACK · Sincronizador | FW: `smartSleep` só escuta logo depois de transmitir; um "ligar" entregue horas depois é perigoso | Preservar; corrigir validade do comando administrativo ([ADR-05](decisoes/adr-05-validade-da-caixa-postal.md)) | RF-CMD-09 | ACK |
| **CB-14 — Desligar a confirmação** | `DISABLE_ACK_SYNC` cancela fila e comando em voo com aviso; comando que sai sem confirmação leva `bypass: true` | ACK · Sincronizador, Monitor de Falhas | Sem aviso o botão ficava âmbar para sempre e o Monitor dizia "ACK recebido" | Preservar | RF-CMD-13 | ACK |
| **CB-15 — Retentativa** | 5 s, 10 s, 20 s; 3 tentativas; depois erro com aviso | ACK · Sincronizador | GW: `send(…, false)`; o eco pode se perder no rádio | Preservar | RF-CMD-05 | — |

## Vigilância e alertas de rede

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-16 — Status do nó** | `SEM DADOS`, `OFFLINE` (idade > timeout), `SEM HEARTBEAT` (só quem já mandou heartbeat, idade > timeout), `ONLINE`. Sem `SEM ACK` | MQTT · Watchdog da rede | FW: só o `smartSleep` envia `I_HEARTBEAT`; `lastAck` nunca era gravado | Preservar | RF-REG-10, RF-UI-05 | MTI |
| **CB-17 — Alerta de nó vem do gateway** | O alerta de queda e volta de nó vem do `node_lost`/`node_reconnected` do gateway, com cooldown de 5 min e 2 min por nó e deduplicação por estado | ACK · Monitor de Falhas | GW: `M360Registry` usa timeout fixo e não conhece `[ON]` | **Corrigir**: alerta pela transição de status do próprio backend; evento do gateway é só evidência (AD-8) | RF-WDG-02, RF-NOT-03 | — |
| **CB-18 — Gateway offline** | Por gateway: 120 s sem nenhuma mensagem (status ou telemetria) → alerta, repetido a cada 5 min enquanto offline; volta alerta uma vez | ACK · Verifica Gateway Offline, Gateway Status | GW: heartbeat a cada 60 s | Preservar | RF-WDG-01, RF-NOT-03 | — |
| **CB-19 — Reset de fábrica** | Alerta `factory_reset` com a origem (cooldown 60 s), mas o `gateway_offline` seguinte também é alertado | ACK · Monitor de Falhas | GW: `M360::FactoryReset` publica e apaga a configuração | **Corrigir**: suprimir o offline seguinte | RF-NOT-03, RF-PRV-09 | ACK |
| **CB-20 — Nó expira em 48 h** | Nó sem contato há 48 h é **apagado** do registro | ACK · Limpeza TTL, Mapeia nós | Fantasmas de renumeração | **Corrigir**: `EXPIRED`, sem apagar histórico | RF-REG-11 | — |
| **CB-21 — Rejeição do gateway** | `command_rejected` e `command_send_failed` alertados com o gateway e o motivo, cooldown 60 s por nó | ACK · Monitor de Falhas | GW: `Translator::validate()` e falha de rádio publicam em `out/events` | Preservar, ligado ao comando em voo | RF-CMD-06, RF-NOT-04 | — |

## Irrigação

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-22 — Rega conta antes de abrir** | O Motor B grava a hora da última rega e manda "INICIADA" antes do eco do ON | Irrigação · Motor de Regras B | — (defeito) | **Corrigir**: run começa no `CONFIRMADO` | RF-IRR-06, RF-IRR-12 | — |
| **CB-23 — B espera A** | O Motor B não rega enquanto o prazo do Canteiro A está ativo (Camada 1.1) | Irrigação · Motor de Regras B | HW: MUX CD74HC4067, um canal por vez; ligar o 32 desliga o 31 e corta a lâmina do controle | Preservar, generalizado ao grupo | RF-IRR-11 | IRR |
| **CB-24 — Prazo com folga** | O Reconciliador só fecha prazo vencido há mais de 5 s; o temporizador do nó de origem tem a vez | Irrigação · Reconciliador | Evita OFF duplo no instante do prazo | Preservar | RF-IRR-07 | IRR |
| **CB-25 — Backstop de 660 s** | Solenóide 31–33 ligada sem prazo há > 660 s recebe OFF, em qualquer gateway; nó sem contato há > 660 s é ignorado; bombas fora; canteiro só na principal | Irrigação · Reconciliador | FW: failsafe de 600 s; o backstop só age se ele faltar | Preservar | RF-IRR-07 | IRR |
| **CB-26 — Canteiro A por timer** | 07:00 e 17:00, 300 s, child 31; `runId` impede que um temporizador velho feche rega nova | Irrigação · Controlador A | Parcela de controle do experimento | Preservar | RF-IRR-03 | IRR |
| **CB-27 — OFF em memória** | O OFF é um `setTimeout`; o prazo fica em `global.m360_irrig_deadlines` para o Reconciliador | Irrigação · Controlador A, Motor B | Limitação do Node-RED | **Abandonar**: OFF é ação persistida (AD-7) | RF-IRR-01, RNF-01 | IRR |
| **CB-28 — Motor de cinco camadas** | Soak, sanitização, travas, balanço hídrico, corte mínimo; parâmetros da §9.3; teto de **600 s** | Irrigação · Motor de Regras B | Teto igual ao failsafe é corrida com o firmware | Preservar a lógica; teto `failsafe − 15 s` = 585 s | RF-IRR-02, RF-IRR-04 | IRR |
| **CB-29 — Dado velho vira neutro** | Previsão ou clima com mais de 2 h é trocado por 20 °C / 20 % e previsão vazia; o status avisa "dados velhos" | Irrigação · Motor de Regras B | Sem isso a última chance de chuva adiava a rega por dias | **Corrigir**: reserva Open-Meteo e camadas puladas registradas ([ADR-06](decisoes/adr-06-clima-velho-no-motor-b.md)) | RF-IRR-04, §7.3 | IRR |
| **CB-30 — Entradas do motor** | Só da instalação principal: Nó 2 (`type 37` ou `3`) e Nó 4 (11 `V_TEMP`, 12 `V_HUM`) | Irrigação · Coletor Telemetria B | FW: solo é `V_LEVEL` em ADC bruto; a M360-ACT não tem DHT, a fonte de clima é o Nó 4 (`LOW_POWER`, 30 min) | Preservar, com fonte configurável | RF-IRR-04, D-04 | IRR |
| **CB-31 — Volume** | Retângulo à esquerda, `dt ≤ 720 s`, acumulador por gateway e nó; só leitura real | ACK · Filtro Vazão e Volume | FW: `staleForced` (~11 min sem amostra com vazão estável); vazão YF-S201 em L/min | Preservar; contador no banco | RF-VOL-01 | ACK, MTI |
| **CB-32 — Mensagem de rega** | Canteiro pelo child (31 A, 32 B, 33 C) só na principal; sem chat padrão (avisa e não envia) | Irrigação · Formatador Telegram | Antes caía num chat literal | Preservar | RF-NOT-05 | IRR |
| **CB-33 — Previsão para o motor** | Open-Meteo a cada 30 min; janela de 4 h para chuva; ET₀ do dia | Irrigação · Processar Variáveis Agroclimáticas | EXT | Preservar | §6.4 | IRR |

## Painel manual e comandos administrativos

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-34 — Payload sempre string** | Comando de relé sai com `"0"` ou `"1"`; o `mqtt out` recebe string | Solenóides/Bombas · Despachantes; MQTT · Pub | FW: `getBool()` faz `atoi()`; qualquer outro payload **desliga** o relé | Preservar, com teste de propriedade | RF-CMD-03, cenário 1 | MTI |
| **CB-35 — Cores do botão** | Âmbar ao clicar, verde só pelo eco, vermelho por erro, índigo na caixa postal; `ack = 1` ignorado | Solenóides/Bombas · Feedback Visual | AD-3 | Preservar | RF-UI-01 | IRR |
| **CB-36 — Painel por instalação** | Seletor de gateway; só o gateway selecionado pinta os botões | Solenóides · Processador do Comando UI, Feedback | Mesmo Nó 99 em duas propriedades | Preservar | RF-UI-01 | IRR |
| **CB-37 — Preempção no painel** | Ligar B apaga o botão do A (eco `0` do preemptado) | Solenóides · Feedback Visual | HW: MUX de um canal | Preservar | RF-UI-01, §8 | IRR |
| **CB-38 — Comandos administrativos** | `REPRESENT`, `FORCE_UPDATE`, `DEBUG_NET`, `SET_INTERVAL` 1..1440 sem valor padrão; ação desconhecida não envia | Solenóides · Processador do Comando UI; MQTT · Tradutor | FW: o nó ignora intervalo fora de 1..1440 sem avisar | Preservar | RF-CMD-02, RF-UI-02 | MTI |
| **CB-39 — Lista de nós** | Nós cadastrados **escritos no fluxo** por gateway (0001: 1, 2, 4, 99; 0002: 1, 99) mais os ativos, só 1..254 | Solenóides · Atualiza Opções do Dropdown | Comandar nó antes da primeira leitura depois de um restart | **Corrigir**: lista vem do registro e dos nós esperados da instalação | RF-UI-02, RF-PRV-01 | IRR |
| **CB-40 — Injects de teste** | Publicam direto no broker, sem Sincronizador nem confirmação; gateway do inject ou do painel | MQTT · Pub MQTT Injects | Diagnóstico de bancada | **Abandonar**: o backend tem só o despachante (AD-5); diagnóstico vira `ler`/`debug_net` pela API | RF-CMD-01 | MTI |

## Telegram, boletim e relatório diário

| ID | Comportamento hoje | Nó do Node-RED | Por quê | Destino | Requisito | Prova |
|---|---|---|---|---|---|---|
| **CB-41 — Hora da Open-Meteo** | `time` + `utc_offset_seconds`; hora corrente e saudação em Brasília | Irrigação · Parser; Telegram · Boletim | EXT: `time` vem sem offset; o servidor roda em UTC | Preservar | RNF-07, §6.4 | IRR, MTI |
| **CB-42 — Boletim sem dados** | Resposta sem horas vira erro, sem envio | Telegram · Boletim | Sem isso saía "Condições Ideais" com tudo zero | Preservar | RF-NOT-06 | MTI |
| **CB-43 — Escape de Markdown** | Nome do usuário e `details` escapados (`_ * ` [`) | Telegram · Tratar Comandos; ACK · Monitor de Falhas | EXT: Markdown inválido = HTTP 400 e mensagem perdida | Preservar | RF-NOT-09 | MTI |
| **CB-44 — Acesso ao bot** | `/start <TELEGRAM_INVITE_TOKEN>` inscreve; `/start` sozinho só mostra o chat ID; `/status` e `/tempo` só para chat principal e inscritos; inscrição não troca o principal | Telegram · Tratar Comandos | Antes qualquer `/start` recebia alertas e consultava a estufa | Preservar, com segredo por instalação | RF-NOT-02, RF-NOT-10, RF-PRV-10 | MTI |
| **CB-45 — Relatório da principal** | Só logs e métricas do gateway principal vão ao Gemini | IA · Radar M360 | Relatório é da propriedade | Preservar, por instalação | RF-NOT-07 | MTI |
| **CB-46 — Volume do dia** | Diferença do acumulador para o fechamento anterior; sem base, `null` | IA · Radar M360 | O acumulador nunca zera | Preservar, do banco | RF-NOT-07, RF-VOL-03 | MTI |
| **CB-47 — D-1 por rotação** | `ultimo` vira `prev` só quando a data muda; reenvio no mesmo dia mantém o D-1 | IA · Radar M360 | Reenvio manual depois de falha do Gemini | Preservar (`daily_metrics` por data) | RF-NOT-07 | MTI |
| **CB-48 — Envio do relatório** | Partes de até 4000 caracteres `(i/n)`; HTTP 400 reenvia uma vez sem Markdown; resposta sem `parts` (`SAFETY`) não quebra | IA · Snapshot, Reenvio sem Markdown | EXT: limite de 4096 do Telegram; Markdown do LLM nem sempre válido | Preservar | RF-NOT-07 | MTI |
| **CB-49 — Segredos** | Token e chave lidos do ambiente para a RAM, nunca para o store `file`; chat principal vira assinante "Admin" no boot | ACK · Configurações Globais | AD-18 | Preservar; ausência impede o start | RNF-04, RF-NOT-01 | — |
| **CB-50 — `/status`** | Clima do Nó 4 (0 °C é leitura, não N/A), vazão e alimentação do Nó 99, status dos Nós 1, 2, 4, 99 e de cada gateway | Telegram · Tratar Comandos | D-04 | Preservar | RF-NOT-02 | MTI |

## Infraestrutura do Node-RED

| ID | Comportamento hoje | Por quê | Destino | Requisito |
|---|---|---|---|---|
| **CB-51 — Contexto pode não persistir** | O comentário do Reconciliador afirma que o servidor tem `contextStorage` só em memória; o código usa `'file'` com reserva em RAM. [ASSUMPTION: não conferido no `settings.js` do servidor] | Se for memória, um restart apaga registro de nós, prazos de rega, assinantes e volume | Abandonar: tudo em banco | RNF-02 |
| **CB-52 — Histórico curto** | Séries com 3000 pontos no contexto; log MQTT com 6000 mensagens em RAM; exportação CSV em `/api/mqtt-log/export` **sem autenticação** | Limite do contexto | Corrigir: banco, retenção e API autenticada | RF-ING-04, RF-UI-06, RNF-08 |
| **CB-53 — Deploy por aba** | `nr_deploy.py` com backup e diff; a aba Irrigação só sobe com o failsafe gravado | Servidor à frente do repo em 2026-09-24 | Abandonar na fase 7 | — |

## Defeitos que o backend não pode herdar

Cinco comportamentos do Node-RED são limitações, não regras. Copiar o `flows.json` linha a linha os reproduziria:

1. **OFF em memória (CB-27).** Redeploy ou restart no meio da rega deixa só o Reconciliador e o failsafe entre a válvula e o desperdício.
2. **Rega contada antes de abrir (CB-22).** Um ON que falha ainda bloqueia o B pelo soak time e avisa "INICIADA".
3. **Alerta de nó pelo gateway (CB-17).** O timeout fixo do `M360Registry` gera `node_lost` falso nos nós `[ON]`.
4. **Clima neutro inventado (CB-29).** 20 °C / 20 % entram no balanço hídrico como se fossem medição.
5. **Teto de rega igual ao failsafe (CB-28).** 600 s de rega disputam com 600 s de failsafe.

## Estado guardado no contexto do Node-RED

O que a migração de dados ([`plano-migracao-nodered.md`](plano-migracao-nodered.md)) precisa ler, chave por chave:

| Chave | Escopo | Conteúdo | Destino |
|---|---|---|---|
| `mys_nodes` | global (`file`) | Registro `"<CAR>:<nodeId>"` com children, valores, sketch, intervalo, timeout | `node`, `child`, `actuator_state` (`certain = false`) |
| `m360_gateways` | global | Prefixo, `lastSeen`, `online` por CAR | `installation`, `gateway` |
| `m360_gw_principal` | global | `0001` | Instalação com canteiros |
| `m360_mailbox` | global | Caixa postal por nó | Não migra: expira em 30 min; esvaziar antes do corte |
| `m360_irrig_deadlines` | global | Prazos de rega abertos | Não migra: corte só com o grupo quieto (AD-6) |
| `flow_vol_node_<CAR>_<nó>_<child>` | global | Volume acumulado em litros | `counter`, como deslocamento inicial datado (AD-21) |
| `telegram_subscribers`, `TELEGRAM_CHAT_ID` | global (`file`) | Assinantes e chat principal | `telegram_subscriber` |
| `m360_daily_metrics_prev`, `m360_daily_metrics_ultimo` | global (`file`) | Fechamentos D-1 e do último dia | `daily_metrics` |
| `last_irrig_b_time` | flow (Irrigação) | Último início do B | `irrigation_bed.last_irrigation_at` |
| `hist_*` | flow (`file`) | Séries dos gráficos | Opcional, `reading` com `source = nodered_import` |

## Open questions

| ID | Pergunta | Dono | Quando |
|---|---|---|---|
| OQ-C1 | O `settings.js` do servidor tem store `file` no `contextStorage`? (CB-51) | Dono do projeto | Antes da fase 1 da migração |
| OQ-C2 | REPRESENT da rede inteira: os nós LP recebem pela caixa postal (requisito) ou ficam de fora como hoje (CB-12)? | Épico 5 | Antes da história do painel administrativo |
