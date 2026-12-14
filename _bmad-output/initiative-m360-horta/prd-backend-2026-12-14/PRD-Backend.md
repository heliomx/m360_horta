---
title: "PRD — Backend M360 Horta (substituto do Node-RED)"
template: prd
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/initiative-m360-horta.md
supersedes:
  - docs/especificacao-backend-m360.md (v1.3, 2026-10-17)
companions:
  - PRD-Backend-requisitos.md
  - catalogo-comportamentos-nodered.md
  - contrato-mqtt.md
  - plano-migracao-nodered.md
  - decisoes/adr-01-linguagem-e-runtime.md
  - decisoes/adr-02-banco-de-dados.md
  - decisoes/adr-03-interface-web.md
  - decisoes/adr-04-serializacao-de-comandos.md
  - decisoes/adr-05-validade-da-caixa-postal.md
  - decisoes/adr-06-clima-velho-no-motor-b.md
sources:
  - src/DRY/horta/nodered/flows.json (commit 6770774, 2026-12-14)
  - docs/especificacao-backend-m360.md (v1.3)
  - _bmad-output/initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md
  - src/DRY/horta/inventario.md
  - CLAUDE.md
---

# PRD — Backend M360 Horta (substituto do Node-RED)

## Table of Contents

- [Problem and users](#problem-and-users) — por que trocar o Node-RED, quem usa, o que já existe
- [OKRs](#okrs) — o que o corte precisa provar, com as três faixas
- [Scope and non-goals](#scope-and-non-goals) — dentro, depois, nunca; o que não pode mudar
- [Invariants](#invariants) — INV-1 a INV-10, regras que nenhum épico quebra
- [Shared nouns and seams](#shared-nouns-and-seams) — instalação, comando, rega; broker, Telegram, LLM
- [Journeys](#journeys) — UJ-1 a UJ-5
- [Capabilities Matrix](#capabilities-matrix) — CAP-1 a CAP-10 por épico e OKR
- [Epic map](#epic-map) — épicos 4 a 8 e 10, e o primeiro a fazer
- [Deferred decisions and risks](#deferred-decisions-and-risks) — decisões adiadas, riscos e portões

## Problem and users

**Leitores e base.** Quem implementa o backend, quem planeja os épicos 4 a 8 e 10, e o dono do projeto. Este PRD substitui a [especificação do backend v1.3](../../../docs/especificacao-backend-m360.md) e fica abaixo do [PRD da iniciativa](../prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md), que continua dono da visão, das métricas SM-n e dos requisitos FR-n. O detalhe, requisito a requisito, está em [`PRD-Backend-requisitos.md`](PRD-Backend-requisitos.md). A análise reversa do Node-RED está em [`catalogo-comportamentos-nodered.md`](catalogo-comportamentos-nodered.md).

**O problema.** A estufa piloto é comandada por um Node-RED de 7 abas e 49 function nodes. Ele funciona, mas as regras que o mantêm seguro existem só como código JavaScript espalhado, e três delas não sobrevivem a um restart:

- o desligamento da rega é um temporizador em memória (CB-27);
- o registro de nós, os prazos de rega e o volume ficam no contexto do Node-RED, talvez só em RAM (CB-51);
- o histórico tem no máximo 3000 pontos por série (CB-52).

O Índice Manejo360 só vale se a atuação for confiável. Um ciclo medido sobre essa base mede falhas, não manejo (PRD da iniciativa §6).

**O que mudou desde a v1.3.** Em dezembro de 2026 o Node-RED passou por três revisões de código e 12 commits desde a base da v1.3. Saíram dali regras novas, cada uma amarrada a uma limitação de firmware ou de hardware. Exemplos: o Canteiro B espera o A porque o MUX liga um canal só, e a vazão aceita 11 minutos sem amostra porque o Nó 99 só reenvia valor estável a cada 10 ciclos. Essas regras estavam no código e em nenhum documento. Este pacote as escreve antes de alguém reimplementar o backend a partir de uma especificação defasada.

**Quem usa.**

| Pessoa | O que precisa |
|---|---|
| **Técnico da estufa** | Comandar e saber, sem ambiguidade, se o nó aplicou; ser avisado uma vez por evento |
| **Pesquisador** | Duas parcelas regando sozinhas, cada rega e cada decisão do motor registradas, Índice no fim do ciclo |
| **Produtor (assinante do bot)** | Consultar a estufa e receber alertas pelo Telegram |
| **Administrador** | Subir propriedade nova sem editar arquivo nem recompilar (épico 10) |

**Não usuários.** Quem configura firmware ou placas: isso é dos épicos 1, 3, 9 e 11.

## OKRs

> Faixas propostas por mim a partir das métricas SM-n do PRD da iniciativa e do que o Node-RED entrega hoje. Todas aguardam a sua reação. [ASSUMPTION: bandas não confirmadas pelo dono do projeto]

**O1 — A atuação é confiável sem depender do processo estar de pé.**

| OKR | Medida | Hoje | Passable | Good | Excellent | Como e quando se mede | Épicos |
|---|---|---|---|---|---|---|---|
| **OKR-1 — Comando confirmado** | % de `atuar` que chegam a `CONFIRMADO` pelo eco | Sem registro: o Node-RED não guarda comandos | 20/20 no corte da fase 3 | ≥ 99 % por mês | ≥ 99,9 % | Tabela `command`, mensal | 5, 6 |
| **OKR-2 — Rega fechada** | Regas com OFF perdido ou duplicado | Desconhecido; o OFF é temporizador em memória | 0 no teste de kill | 0 em 30 dias | 0 em todo o ciclo | Teste de kill (RNF-01) e `irrigation_run` | 6 |
| **OKR-3 — Motor sempre avaliado** | Avaliações do motor B registradas por dia | Só `node.status`, nada persiste | 280/288 | 288/288 | 288/288 com a origem do clima em todas | `rule_evaluation`, diário | 6 |

**O2 — O Node-RED sai sem que a estufa perceba.**

| OKR | Medida | Hoje | Passable | Good | Excellent | Como e quando se mede | Épicos |
|---|---|---|---|---|---|---|---|
| **OKR-4 — Paridade de comportamento** | % das linhas `CB-nn` com destino Preservar ou Corrigir cobertas por teste do backend | 0 % (53 testes no Node-RED) | 100 % das linhas de atuação e irrigação | 100 % de todas | 100 % e testes do Node-RED portados como vetores | CI do backend, a cada fase | 4–8 |
| **OKR-5 — Dias sem regressão** | Dias seguidos com OKR-1 ≥ 99 %, OKR-2 = 0 e OKR-3 = 288 depois do corte | — | 14 (SM-6) | 30 | Um ciclo de alface inteiro | Fase 7 da migração | 8 |
| **OKR-6 — Histórico completo** | Mensagens no `message_log` em relação ao Central Logger, nos 7 dias de sombra | — | ≥ 99 % | 100 % | 100 % e nenhuma leitura `NaN` | Contagem por tópico, fase 1 | 4 |

**Contra-métricas.**

| Vigiar | Mantém honesto |
|---|---|
| Alertas por dia por instalação (SM-C2) | OKR-1: mais confirmação não pode virar mais ruído |
| Regas fechadas pelo reconciliador (SM-C3) | OKR-2: zero OFF perdido à custa do reconciliador fazendo o trabalho do agendador |
| Avaliações `ADIADA_GRUPO_OCUPADO` e `STANDBY` com solo seco (SM-C4) | OKR-3: avaliar sempre não é regar quando precisa |
| Comandos `EXPIRADO` na caixa postal (SM-C5) | OKR-1: validade curta não pode esconder nó que não acorda |

## Scope and non-goals

**Dentro (MVP do backend):**

- Tudo que o Node-RED faz hoje nas 7 abas, com destino Preservar ou Corrigir no catálogo.
- Persistência em banco de leituras, registro, comandos, regas, contadores, assinantes e fechamentos diários.
- Agendador durável, reconciliador, API autenticada, painel web com SSE e notificador Telegram.
- **Duas instalações desde o primeiro dia**, `DF/0001` com regras e `DF/0002` só com telemetria e comando manual. O PRD da iniciativa deixava multi-propriedade para a versão seguinte (E3), mas a produção já roda assim desde 2026-11-26. [ASSUMPTION: isolamento por instalação no MVP; descoberta, checklist e papéis ficam no épico 10]
- Simulador de nó e teste de contrato com o `inventario.md`.

**Depois:**

| Item | O que traz para dentro |
|---|---|
| Descoberta de instalação, checklist de comissionamento, canal de rádio por instalação (épico 10) | Terceira propriedade real |
| Papéis além de `admin` (D-06) | Segundo operador que não deve comandar |
| Regra de dosagem para as peristálticas | Protocolo agronômico de pH e suplemento |
| Grafana sobre o banco | Pedido de análise de longo prazo fora do painel |

**Nunca:**

- Regra de rega no gateway (AD-8).
- Comando publicado fora do despachante, inclusive injects de teste (AD-5, CB-40).
- Backend que desative failsafe, exclusão do MUX ou estado seguro no boot (AD-2).
- App móvel nativo; o celular usa o Telegram.

**O que muda e o que não pode mudar.**

| Fica igual | Muda | Entra | Não pode mudar |
|---|---|---|---|
| Tópicos e payloads MQTT ([`contrato-mqtt.md`](contrato-mqtt.md)) | OFF de memória para ação persistida | Banco, API, auditoria de comando | Payload `"0"`/`"1"` no `V_STATUS` |
| Motor de cinco camadas e parâmetros | Alerta de nó: do evento do gateway para o status próprio | `rule_evaluation` por avaliação | Confirmação só pelo eco |
| Comandos do bot e horários dos boletins | Clima velho: de 20 °C / 20 % para reserva registrada | Painel de comandos e regas | `B` não rega enquanto `A` rega |
| Cores e comportamento dos botões | Nó expirado: de apagado para `EXPIRED` | Exportação sem limite de 3000 pontos | Bombas 38/39 nunca fecham por backstop |

**Ambição.** Seis épicos para uma equipe de uma pessoa é muito. O ponto de virada é o épico 6: só ele tira o `mux99` do Node-RED. Os épicos 7 e 8 podem esperar sem risco para a estufa, porque o Node-RED continua mandando Telegram e o Índice sai dos dados exportados. O menor primeiro corte que se defende é **4 + 5 + 6**. [ASSUMPTION: equipe de uma pessoa e sem data fixa]

## Invariants

As travas abaixo vêm das decisões de arquitetura (`AD-n`) e da análise reversa. Cada uma cita a origem.

- **INV-1 — Eco confirma:** O backend shall marcar uma atuação como `CONFIRMADO` só pelo eco de aplicação: nó-alvo e instalação iguais, `1/0/2`, mesmo child, mesmo payload (AD-3, CB-11).
- **INV-2 — Payload de relé:** IF um comando `V_STATUS` tiver payload diferente de `"0"` ou `"1"`, THEN o despachante shall recusá-lo antes de publicar (CB-34).
- **INV-3 — Só o despachante publica:** O backend shall publicar em `{prefixo}/in/#` somente pelo despachante, sem `retain` (AD-4, AD-5).
- **INV-4 — Instalação explícita:** IF um comando não nomear a instalação de destino, THEN o backend shall recusá-lo; não existe instalação padrão (CB-09).
- **INV-5 — Ação futura persistida:** O backend shall guardar todo OFF, retentativa e notificação adiada como linha do agendador (AD-7).
- **INV-5b — ON vencido:** IF um ON agendado vencer sem executar, THEN o agendador shall descartá-lo e registrar o descarte (AD-7).
- **INV-6 — Rega abaixo do failsafe:** O backend shall limitar toda rega a `failsafe_s(child) − 15 s`, contados do primeiro publish do ON (AD-2, CB-28).
- **INV-7 — Um dono por grupo físico:** O backend shall comandar o `mux99` (31–37) inteiro ou nada dele (AD-6).
- **INV-7b — Grupo de outro dono:** IF o `mux99` tiver outro dono, THEN o backend shall recusar o comando e alertar (AD-6).
- **INV-8 — Grupo ocupado:** IF houver rega ativa num canal do `mux99`, THEN nenhuma regra automática shall ligar outro canal do grupo (CB-23).
- **INV-9 — OFF nunca bloqueia:** IF a instalação estiver suspensa, somente-leitura ou em troca de posse, THEN o backend shall aceitar OFF de atuador mesmo assim (AD-22).
- **INV-10 — Segredo ausente:** IF faltar um segredo obrigatório, THEN o backend shall recusar o start com o nome da variável (AD-18, CB-49).

## Shared nouns and seams

| Substantivo | O que é | Estados principais | Dono do registro |
|---|---|---|---|
| **Instalação** | Uma propriedade: um prefixo `m360/{UF}/{CAR}`, um gateway | `PENDENTE`, `COMISSIONANDO`, `ATIVA`, `SUSPENSA` | Backend (banco) |
| **Gateway** | O nó 0 de uma instalação | `ONLINE`, `OFFLINE`, `RESETADO` | Backend, pelo heartbeat |
| **Nó** | `(instalação, nodeId)` com perfil `[LP]`/`[ON]`/`[REP]`/`[PAS]` | `NEW`, `ONLINE`, `SEM HEARTBEAT`, `OFFLINE`, `EXPIRED` | Backend, pela apresentação |
| **Child** | Sensor ou atuador apresentado pelo nó | — | Firmware (`inventario.md`) + backend (grupo, failsafe) |
| **Leitura** | Valor bruto e convertido de um child, com horário de recepção | — | Backend |
| **Comando** | Pedido ao nó com origem e ciclo de vida | `PENDENTE` … `CONFIRMADO`/`FALHOU`/`EXPIRADO` | Backend |
| **Estado do atuador** | Último estado conhecido de um relé, com certeza | `ON`, `OFF`, incerto | Backend, pelo eco |
| **Grupo físico** | Atuadores que não ligam juntos (`mux99`) ou cada bomba | dono: Node-RED ou backend | Backend (tópico de posse) |
| **Rega** | Abertura de uma solenóide com prazo e volume | `ATIVA`, `FINALIZADA`, `RECONCILIADA`, `FALHOU` | Backend |
| **Avaliação** | Uma decisão do motor do B com entradas e camada | — | Backend |
| **Ação agendada** | OFF, cron, avaliação, boletim, relatório | `AGENDADA`, `EXECUTADA`, `FALHOU` | Backend |
| **Contador de volume** | Litros acumulados por child de vazão | — | Backend |
| **Assinante** | Chat do Telegram com acesso à instalação | — | Backend |
| **Fechamento diário** | Métricas de um dia, base do D-1 | — | Backend |

```mermaid
erDiagram
  INSTALACAO ||--|| GATEWAY : tem
  INSTALACAO ||--o{ NO : agrupa
  NO ||--o{ CHILD : apresenta
  CHILD ||--o{ LEITURA : gera
  CHILD ||--o{ COMANDO : recebe
  CHILD ||--|| ESTADO_ATUADOR : tem
  INSTALACAO ||--o{ CANTEIRO : tem
  CANTEIRO ||--o{ REGA : abre
  REGA ||--|| ACAO_AGENDADA : "fecha por"
  REGA }o--|| COMANDO : "liga por"
  CANTEIRO ||--o{ AVALIACAO : decide
  INSTALACAO ||--o{ ASSINANTE : avisa
  INSTALACAO ||--o{ FECHAMENTO_DIARIO : resume
```

```mermaid
stateDiagram-v2
  [*] --> PENDENTE
  PENDENTE --> REJEITADO: validação falhou
  PENDENTE --> AGUARDANDO_DESPERTAR: nó LP dormindo
  AGUARDANDO_DESPERTAR --> PENDENTE: leitura do nó
  AGUARDANDO_DESPERTAR --> EXPIRADO: 30 min
  AGUARDANDO_DESPERTAR --> CANCELADO: substituído no mesmo child
  PENDENTE --> ENVIADO: publish
  ENVIADO --> CONFIRMADO: eco de aplicação
  ENVIADO --> REJEITADO: command_rejected
  ENVIADO --> PENDENTE: timeout, tentativas < 3
  ENVIADO --> FALHOU: timeout, tentativas = 3
  PENDENTE --> CANCELADO: confirmação desligada
```

**Costuras com o que está fora.**

| Sistema | O que atravessa | Dono do outro lado |
|---|---|---|
| Broker MQTT (`mqtt.viridiotech.com.br`) | Telemetria, eventos, heartbeat, comandos ([`contrato-mqtt.md`](contrato-mqtt.md)) | Dono do projeto (servidor) |
| Gateway M360 (firmware) | Validação, ACK de transporte, eventos | Épicos 1 e 9 |
| `inventario.md` | Children, grupos, failsafe | Firmware (AD-1) |
| Node-RED (convivência) | Posse do `mux99`, comandos externos em `in/#` | Este PRD, até a fase 7 |
| Telegram Bot API | Alertas, bot, boletim, relatório | Externo |
| Open-Meteo | Previsão horária | Externo |
| Gemini | Narrativa do relatório | Externo, atrás de interface |

```mermaid
flowchart LR
  N[Nós] -- rádio --> G[Gateway]
  G <-- MQTT in/out/events --> B[(Broker)]
  B <--> BE[Backend]
  B <--> NR[Node-RED<br/>até a fase 7]
  BE -- posse do mux99 --> B
  BE --> TG[Telegram]
  BE --> OM[Open-Meteo]
  BE --> LLM[Gemini]
  INV[inventario.md] -. teste de contrato .-> BE
```

## Journeys

- **UJ-1 — Rega do Canteiro A às 07:00.** O agendador dispara o cron da instalação `DF/0001` (CAP-5). A rega nasce com o OFF agendado (CAP-5) e o despachante liga o child 31 (CAP-3). O eco confirma (CAP-3) e só então sai "INICIADA" no Telegram (CAP-7). Aos 300 s o OFF executa, o eco confirma, o volume é atribuído (CAP-6) e sai "FINALIZADA". Épicos 5, 6, 7.
- **UJ-2 — O motor decide pelo B.** A cada 300 s o motor lê solo do Nó 2, clima do Nó 4 e a previsão (CAP-5). Se o A está regando, a avaliação fica `ADIADA_GRUPO_OCUPADO`. Senão passa pelas cinco camadas, registra a avaliação e, se aprovar, segue como UJ-1 com o child 32. Épico 6.
- **UJ-3 — O técnico liga a bomba NFT pelo painel.** Ele escolhe a instalação (CAP-8) e clica. O botão fica âmbar (CAP-8) e o comando entra na fila do nó (CAP-3). Com o eco, o botão fica verde; sem eco em ~35 s, vermelho com alerta (CAP-7). Épico 5.
- **UJ-4 — O Nó 1 (LP) recebe novo intervalo.** O técnico pede `set_interval(1, 60)`. O nó dorme, então o comando vai para a caixa postal e o botão fica índigo. Quando o nó transmite, o comando sai na janela de despertar, e a leitura do child 254 o confirma (CAP-3). Épico 5.
- **UJ-5 — A rede cai e volta.** O gateway `DF/0002` fica 2 min mudo (CAP-2): alerta de offline, um por transição, com cooldown (CAP-7). O Nó 99 da `DF/0001` passa do `timeout_s`: `OFFLINE` pelo status do próprio backend, não pelo `node_lost` do gateway. Na volta, um alerta de reconexão. Épicos 4, 7.

```mermaid
flowchart TD
  A[cron 07:00] --> R[cria rega + OFF agendado]
  R --> C{grupo mux99 livre?}
  C -- não --> ADI[adia e registra]
  C -- sim --> D[despachante: atuar 99/31=1]
  D --> E{eco em 5/10/20 s?}
  E -- não --> F[FALHOU: cancela OFF, alerta]
  E -- sim --> I[INICIADA + soak time]
  I --> O[OFF no prazo]
  O --> V[volume da rega + FINALIZADA]
```

## Capabilities Matrix

| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| **CAP-1** | **Ingestão e histórico** — toda mensagem persistida, leitura só de dado real | E04 | OKR-6 |
| **CAP-2** | **Registro e vigilância** — nós pela apresentação, status único, gateway offline | E04, E07 | OKR-6 |
| **CAP-3** | **Comandos confirmados** — despachante, fila, retentativa, caixa postal, nó 255 | E05 | OKR-1 |
| **CAP-4** | **Agendador durável** — ações persistidas, idempotentes, OFF vencido executa | E04, E06 | OKR-2 |
| **CAP-5** | **Irrigação A × B** — timer do A, motor do B, exclusão do grupo, reconciliador | E06 | OKR-2, OKR-3 |
| **CAP-6** | **Volume** — integração por child e por rega | E04, E06 | OKR-3 |
| **CAP-7** | **Avisos** — alertas, bot com acesso por convite, boletim, relatório D-1 | E07 | OKR-5 |
| **CAP-8** | **Painel e API** — leitura, comando manual, administração, SSE | E04, E05, E06 | OKR-1 |
| **CAP-9** | **Convivência e corte** — modo somente-leitura, posse do `mux99`, migração de dados, rollback | E04, E06, E08 | OKR-4, OKR-5 |
| **CAP-10** | **Instalações** — isolamento no MVP; descoberta, checklist e convite por instalação depois | E04, E10 | OKR-6 |

## Epic map

Os épicos são os da iniciativa, com o mesmo número e as histórias já cortadas em `tickets/`. Este PRD não os redefine. Ele acrescenta o que a análise reversa achou ("Guardado para este épico").

### E04: Histórico e vigilância confiáveis

- **CAP:** CAP-1, CAP-2, CAP-4 (esqueleto), CAP-6, CAP-8 (leitura), CAP-9 (sombra e migração), CAP-10 (isolamento).
- **Entrega:** o backend ao lado do Node-RED, só lendo, com painel, histórico, status único e backup.
- **Pronto quando:** 7 dias de sombra com contagem igual ao Central Logger e status igual à tabela do Watchdog.
- **OKRs:** OKR-6.
- **Precisa de:** ADR-01, ADR-02 e ADR-03 decididos.

Guardado para este épico:

- História 4.1 ("Decisões do backend e spec v1.4"): este pacote é a entrega dela; falta aprovar os ADRs.
- Duas instalações desde a sombra: `DF/0001` e `DF/0002` (CB-01).
- Perfil só pelo sufixo do sketch; sem fallback por cadência (CB-08).
- Nó expirado vira `EXPIRED`, não some (CB-20).

### E05: Comandos confirmados pelo eco

- **CAP:** CAP-3, CAP-8 (botões das bombas e painel administrativo).
- **Entrega:** o técnico comanda nós e bombas pelo painel novo e sabe se o nó aplicou. O `mux99` fica com o Node-RED.
- **Pronto quando:** 20 comandos manuais confirmados pelo eco; falha simulada chega a `FALHOU` em ~35 s com um alerta.
- **OKRs:** OKR-1.
- **Precisa de:** E04 (simulador, agendador, registro).

Guardado para este épico:

- Serialização por nó, não por gateway, com OFF de segurança na frente da fila ([ADR-04](decisoes/adr-04-serializacao-de-comandos.md), aceito; CB-10).
- Caixa postal: mesmo child substitui com aviso, validade de 30 min para atuação e `max(24 h, 2 × intervalo)` para comando administrativo, só leitura libera ([ADR-05](decisoes/adr-05-validade-da-caixa-postal.md), aceito; CB-13).
- Nó 255 só para `REPRESENT`, unicast a cada 500 ms (CB-12).
- Desligar a confirmação cancela pendentes com aviso (CB-14).

### E06: Irrigação durável A × B

- **CAP:** CAP-4, CAP-5, CAP-6 (volume por rega), CAP-9 (troca de posse).
- **Entrega:** as duas parcelas regando sozinhas, com OFF garantido e cada decisão explicada.
- **Pronto quando:** 3 dias de A com OFF confirmado; teste de kill no meio da rega; 7 dias de avaliações do B registradas.
- **OKRs:** OKR-2, OKR-3.
- **Precisa de:** E05.

Guardado para este épico:

- B espera A, generalizado ao grupo (CB-23, RF-IRR-11).
- Rega só começa no eco do ON (CB-22, RF-IRR-12).
- Folga de 5 s e nó silencioso fora do backstop (CB-24, CB-25).
- Clima velho: reserva Open-Meteo, não 20 °C / 20 % ([ADR-06](decisoes/adr-06-clima-velho-no-motor-b.md), CB-29).
- Teto de 585 s, não 600 (CB-28).

### E07: Avisos e relatórios no Telegram

- **CAP:** CAP-7, CAP-2 (alertas de rede).
- **Entrega:** alertas uma vez por evento, bot de consulta, boletim e relatório servidos pelo backend.
- **Pronto quando:** mensagens equivalentes às atuais e assinantes migrados.
- **OKRs:** OKR-5.
- **Precisa de:** E04.

Guardado para este épico:

- Alerta de nó pela transição de status do backend, não pelo `node_lost` do gateway (CB-17).
- Suprimir o offline depois de `factory_reset` (CB-19).
- Convite com segredo; `/status` e `/tempo` restritos (CB-44).
- Relatório: D-1 por rotação, volume do dia, partes de 4000 caracteres, reenvio sem Markdown (CB-46 a CB-48).

### E08: Indicadores do experimento e corte do Node-RED

- **CAP:** CAP-9.
- **Entrega:** o Índice Manejo360 sai da plataforma e a estufa passa a depender só do backend.
- **Pronto quando:** 14 dias sem regressão depois de parar o Node-RED (OKR-5).
- **OKRs:** OKR-4, OKR-5.
- **Precisa de:** E06, E07.

Guardado para este épico:

- Migração do contexto (`mys_nodes`, volume como deslocamento datado, assinantes, D-1) pelo [plano de migração](plano-migracao-nodered.md).

### E10: Várias propriedades numa plataforma

- **CAP:** CAP-10.
- **Entrega:** propriedade nova do gateway ligado às regras habilitadas, sem editar arquivo.
- **Pronto quando:** cenários 16 a 23 dos requisitos passam.
- **OKRs:** OKR-6.
- **Precisa de:** E04; épico 9 para o canal de rádio.

Guardado para este épico:

- Convite por instalação, gerado e revogável na UI (RF-PRV-10).
- Lista de nós esperados por instalação no lugar da lista escrita no fluxo (CB-39).

**Primeiro épico: E04.** Ele é pré-requisito de todos e não comanda nada, então não arrisca a estufa. O menos certo é o **E06**: a troca de posse do `mux99` é o único passo que pode cortar uma rega em curso.

## Deferred decisions and risks

| ID | Decisão ou pergunta | Quem decide | Quando |
|---|---|---|---|
| **OQ-1** | Linguagem e runtime ([ADR-01](decisoes/adr-01-linguagem-e-runtime.md)) | Dono do projeto | Antes da história 4.2 |
| **OQ-2** | Banco ([ADR-02](decisoes/adr-02-banco-de-dados.md)) | Dono do projeto | Antes da história 4.2 |
| **OQ-3** | Interface web ([ADR-03](decisoes/adr-03-interface-web.md)) | Dono do projeto | Antes da história 4.10 |
| **OQ-4** | Serialização por nó ou por gateway ([ADR-04](decisoes/adr-04-serializacao-de-comandos.md)) | Épico 5 | **Resolvida** 2026-12-14: por nó |
| **OQ-5** | Validade da caixa postal ([ADR-05](decisoes/adr-05-validade-da-caixa-postal.md)) | Épico 5 | **Resolvida** 2026-12-14: 30 min atuação, `max(24 h, 2 × intervalo)` administrativo |
| **OQ-6** | Clima velho no motor do B ([ADR-06](decisoes/adr-06-clima-velho-no-motor-b.md)) | Pesquisador | Antes da história 6.4 |
| **OQ-7** | Faixas das OKRs | Dono do projeto | Antes de fechar este PRD |
| **OQ-8** | `contextStorage` do servidor tem store `file`? (CB-51) | Dono do projeto | Antes da migração de dados (4.12) |
| **OQ-9** | REPRESENT da rede: LP pela caixa postal ou de fora? (CB-12) | Épico 5 | Antes da história 5.5 |

**Riscos.**

| Risco | O que se faz |
|---|---|
| A troca de posse do `mux99` corta uma rega | A troca só ocorre com o grupo quieto (AD-6); ensaio no simulador |
| Implementar pela v1.3 em vez desta versão | A v1.3 marcada como superada; o catálogo cita cada mudança |
| Failsafe e Nó 99 ainda não regravados com o prazo que não rearma | A aba Irrigação do Node-RED segue pendente do mesmo portão; nenhuma fase que comanda o `mux99` começa antes |
| Equipe de uma pessoa | Corte em 4 + 5 + 6; 7 e 8 depois |

**Portões.**

| Portão | Dono | Antes de |
|---|---|---|
| Failsafe que não rearma gravado no Nó 99 de `DF/0001` e testado | Dono do projeto | Fase 3 da migração |
| ADR-01 a ADR-03 aceitos | Dono do projeto | História 4.2 |
| 7 dias de sombra com paridade | Épico 4 | Fase 3 |
