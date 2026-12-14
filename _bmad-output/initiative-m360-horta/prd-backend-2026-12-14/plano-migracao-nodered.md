---
title: "Plano de migração Node-RED → backend"
template: migration-plan
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
sources:
  - docs/especificacao-backend-m360.md v1.3 §10
  - _bmad-output/initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md (AD-6, AD-7, AD-21, AD-22)
  - src/DRY/horta/nodered/DEPLOY.md
  - catalogo-comportamentos-nodered.md
---

# Plano de migração Node-RED → backend

## Table of Contents

- [Summary](#summary) — estratégia, ponto sem volta, portões
- [Scope and blast radius](#scope-and-blast-radius) — o que muda de dono e quem sente
- [Parity and verification proof](#parity-and-verification-proof) — consultas e contagens por fase
- [Rollback and point of no return](#rollback-and-point-of-no-return) — gatilhos e desfazer por fase
- [Coexistence and backfill](#coexistence-and-backfill) — posse por grupo, dados do contexto
- [Cutover sequence](#cutover-sequence) — fases 0 a 7
- [Communication and decommission](#communication-and-decommission) — avisos e aposentadoria
- [Open questions](#open-questions)

## Summary

| Item | Valor |
|---|---|
| **De → para** | Node-RED (`nr.viridiotech.com.br`, 7 abas) → backend no mesmo servidor, com banco |
| **Estratégia** | Estrangulamento por capacidade: o backend lê tudo desde a fase 1 e assume uma capacidade por fase. A unidade de troca de comando é o **grupo físico** (AD-6): bombas 38 e 39 na fase 3, `mux99` inteiro na fase 4 |
| **Prova de paridade** | Contagem e diff contra o Node-RED em modo sombra; os 53 testes do Node-RED portados como vetores |
| **Ponto sem volta** | Nenhum até a fase 7. Mesmo depois, o rollback é religar o Node-RED com os dados exportados; o que se perde é o histórico novo no Node-RED, não a operação |
| **Pré-condição dura** | Failsafe que não rearma gravado no Nó 99 de `DF/0001` e testado em bancada antes de qualquer fase que comande o `mux99` |

## Scope and blast radius

| O que | Hoje | Depois | Quem sente uma troca ruim |
|---|---|---|---|
| Assinatura de telemetria | Node-RED | Os dois (fases 1–6), backend (7) | Ninguém: ler não interfere |
| Comando de bombas 38/39 | Node-RED (aba Bombas, injects) | Backend desde a fase 3 | Hidroponia NFT: bomba sem failsafe |
| Comando do `mux99` (31–37) | Node-RED (Irrigação, Solenóides) | Backend desde a fase 4 | Canteiros A e B: rega cortada pela preempção |
| Regras A e B | Node-RED | Backend (fases 4 e 5) | Experimento: lâmina errada invalida o ciclo |
| Telegram (alertas, bot, boletim, relatório) | Node-RED | Backend (fase 6) | Técnico e produtor: aviso duplicado ou ausente |
| Dashboard | Node-RED | Backend (fase 2 em diante) | Técnico |
| Contexto do Node-RED | `mys_nodes`, volume, assinantes, D-1 | Banco (migração única, fase 1) | Volume e D-1 do relatório |

**Tolerâncias.** Perda de telemetria: zero na sombra (OKR-6). Janela de manutenção: só fora dos crons do A (07:00, 17:00) e com o grupo quieto. Regras ligadas em dois lados ao mesmo tempo: nunca (INV-7).

**Consumidores escondidos.** O `nr_deploy.py` e o MCP `node-red` usam a API do Node-RED; o `DEPLOY.md` e o `CLAUDE.md` descrevem o Node-RED como operação; o `inventario.md` §8 é o "Contrato com o Node-RED". Todos mudam na fase 7.

## Parity and verification proof

| Fase | Verificação mecânica | Tolerância |
|---|---|---|
| 1 | Mensagens por tópico em 24 h: `SELECT topic, count(*) FROM message_log WHERE ts >= now()-'24h' GROUP BY 1` contra o Central Logger exportado em CSV | Diferença ≤ 1 % por tópico; zero leituras `NaN` em `reading` |
| 1 | Status por nó a cada hora: API `/api/nodes` contra a tabela do Watchdog do Node-RED | Iguais, salvo `SEM ACK` (que o backend não tem) e `node_lost` falso do gateway (CB-17) |
| 1 | Volume: `counter` contra `flow_vol_node_0001_99_21` | Diferença ≤ 2 % em 7 dias (os dois integram pelo retângulo à esquerda e 720 s) |
| 2 | Gráficos: mesma janela, mesmo número de pontos por série | Contagem igual ± 1 % |
| 3 | 20 comandos manuais às bombas: estado `CONFIRMADO` e eco em `message_log` | 20/20 (OKR-1) |
| 3 | Falha simulada (simulador sem eco): estado `FALHOU` | 3 publishes em 5, 10 e 20 s, `FALHOU` em ~35 s, um alerta |
| 4 | 3 dias do A: cada rega com eco do ON e do OFF e duração 300 ± 5 s | 6/6 regas |
| 4 | Kill no meio da rega de 60 s (RNF-01) | Um OFF, run `FINALIZADA (late_by_reconciler)` |
| 5 | 7 dias do B em sombra: decisão do backend contra a decisão do Node-RED na mesma avaliação | Iguais, salvo as correções do catálogo (CB-22, CB-28, CB-29), cada divergência explicada |
| 6 | 7 dias de alertas: mesmo evento, mesmo destino | Nenhum alerta só num lado sem motivo no catálogo |

Divergência sem explicação para a fase. Divergência explicada por uma linha "Corrigir" do catálogo é esperada e fica registrada.

## Rollback and point of no return

| Fase | Gatilho de rollback | Como desfazer | Tempo |
|---|---|---|---|
| 1–2 | Backend derruba o broker ou o servidor | Parar o container do backend | < 1 min |
| 3 | Comando de bomba sem eco ou duplicado | Devolver a posse das bombas ao Node-RED (tópico de posse); religar os botões da aba Bombas | < 5 min |
| 4–5 | Rega perdida, OFF duplicado, rega do B durante a do A | Com o grupo quieto: posse do `mux99` volta ao Node-RED, levando regas abertas, OFFs pendentes, `last_irrigation_at` e contadores; deploy da aba Irrigação pelo `nr_deploy.py` | < 15 min |
| 6 | Alerta perdido ou duplicado | Religar as abas Telegram e IA Repórter; backend com notificador em modo silencioso | < 5 min |
| 7 | Regressão em 14 dias | Religar o Node-RED com o último `flows.json` e o backup do contexto; backend em `read_only` | < 30 min |

**Ponto sem volta:** não há enquanto o Node-RED existir com backup. Ele passa a existir quando o servidor do Node-RED for desligado e o backup do contexto apagado, o que só acontece no fim da fase 7, depois de 14 dias limpos.

**Ensaio obrigatório:** o rollback das fases 4–5 é ensaiado no simulador antes da fase 4, com rega aberta no momento da troca.

## Coexistence and backfill

**Posse por grupo físico (AD-6).** O backend publica a posse de cada grupo num tópico retido de plataforma, lido pelo Node-RED. Nenhuma fase divide um grupo. A troca só ocorre com o grupo quieto: nenhum atuador ligado, nenhuma rega aberta, caixa postal vazia. Comando a um grupo vindo de quem não é dono gera alerta.

```mermaid
sequenceDiagram
  participant NR as Node-RED
  participant BR as Broker
  participant BE as Backend
  Note over NR,BE: Fase 1–3: mux99 do Node-RED, backend só lê
  BE->>BR: posse/mux99 = nodered (retido)
  NR->>BR: in/99/31/1/0/2 = 1
  BE-->>BE: comando externo registrado (AD-3)
  Note over NR,BE: Fase 4: troca com o grupo quieto
  BE->>BE: confere: nenhum ON, nenhuma rega, caixa vazia
  BE->>BR: posse/mux99 = backend (retido)
  NR->>NR: aba Irrigação desligada antes
  BE->>BR: in/99/31/1/0/2 = 1 (cron 07:00)
```

**Leitura em dobro sem efeito.** Os dois assinam a mesma telemetria. Só o dono de um grupo publica comandos para ele. Comando visto em `in/#` que o backend não emitiu é registrado como externo e participa da correlação de eco (AD-3), para que o eco não vire "não solicitado".

**Migração única de dados do contexto** (fase 1, script idempotente, rodável de novo sem duplicar):

| Origem | Destino | Regra |
|---|---|---|
| `mys_nodes` | `node`, `child`, `actuator_state` | `certain = false`; chave `"<CAR>:<nodeId>"` → `(instalação, nó)` |
| `m360_gateways` | `installation`, `gateway` | Só prefixos com tráfego; `0000` não entra |
| `flow_vol_node_<CAR>_<nó>_<child>` | `counter` | Deslocamento inicial **datado**, nunca sobrescrita (AD-21) |
| `telegram_subscribers`, `TELEGRAM_CHAT_ID` | `telegram_subscriber` | Chat principal separado dos inscritos |
| `m360_daily_metrics_prev`, `_ultimo` | `daily_metrics` | Pela data gravada |
| `hist_*` | `reading` | Opcional, `source = nodered_import` |
| `m360_mailbox`, `m360_irrig_deadlines` | — | Não migram: a troca exige caixa vazia e nenhuma rega aberta |

Antes do script, confirmar se o contexto está no store `file` ou só em RAM (OQ-8): se for RAM, exportar pela API do Node-RED com o processo de pé.

## Cutover sequence

| Fase | Ação | Portão de entrada | Verificação de paridade | Desfazer | Dono |
|---|---|---|---|---|---|
| **0** | Banco, broker local, simulador, CI | ADR-01 a ADR-03 aceitos | Simulador reproduz eco, preempção, failsafe e sono | — | Épico 4 |
| **1** | Ingestor, registro, volume, migração de dados, `read_only: true` | Fase 0 verde | Contagem por tópico, status por nó, volume (7 dias) | Parar container | Épico 4 |
| **2** | API, SSE, painel de leitura | Fase 1 com 7 dias de paridade | Gráficos e mapa conferem | Parar container | Épico 4 |
| **3** | Despachante, painel de comando, administração; posse das bombas 38/39 | Fase 2 em uso diário | 20/20 confirmados; falha simulada | Posse das bombas de volta | Épico 5 |
| **4** | Agendador, Canteiro A, reconciliador; posse do `mux99` | **Failsafe gravado e testado no Nó 99**; rollback ensaiado; grupo quieto | 3 dias do A; teste de kill | Posse do `mux99` de volta | Épico 6 |
| **5** | Motor do B, Open-Meteo, soak time, B espera A | Fase 4 com 3 dias limpos | 7 dias de sombra do B | Regra B desligada; Node-RED reassume | Épico 6 |
| **6** | Telegram completo; abas Telegram e IA Repórter desligadas | Fase 5 | 7 dias de alertas equivalentes | Religar as abas | Épico 7 |
| **7** | Node-RED parado; backup final de `flows.json` e contexto | Fases 3–6 limpas | 14 dias com OKR-1 ≥ 99 %, OKR-2 = 0, OKR-3 = 288 | Religar o Node-RED | Épico 8 |

Durante as fases 3 a 6 a aba Irrigação do Node-RED continua sob a regra do `DEPLOY.md`: só sobe com o failsafe gravado.

## Communication and decommission

- **Antes de cada fase:** avisar no chat principal da estufa a data, o grupo que muda de dono e o comportamento esperado dos alertas.
- **Duplicidade de alerta nas fases 1–5:** o backend sobe com o notificador em modo silencioso (registra, não envia) até a fase 6, para o técnico não receber dois avisos de cada evento.
- **Repouso antes de apagar:** 14 dias depois da fase 7 com o Node-RED parado e o backup guardado.
- **Critérios para aposentar:**
  - backup de `flows.json` e do contexto fora do servidor;
  - `DEPLOY.md`, `nr_deploy.py` e `nr-mcp-login.mjs` marcados como legado;
  - `inventario.md` §8 renomeado para "Contrato com o backend";
  - seção "Deploy no Node-RED" do `CLAUDE.md` movida para histórico;
  - testes `tools/test_*.mjs` portados como vetores do backend (OKR-4).

## Open questions

| ID | Pergunta | Dono | Quando |
|---|---|---|---|
| OQ-P1 | O Node-RED lê o tópico de posse e se recusa a comandar? Exige mudança no `flows.json` antes da fase 3 | Épico 4 | Antes da fase 3 |
| OQ-P2 | O contexto do Node-RED está no store `file`? (OQ-8 do PRD) | Dono do projeto | Antes da fase 1 |
| OQ-P3 | A rede `DF/0002` migra junto ou fica no Node-RED até o épico 10? [ASSUMPTION: migra junto, porque só tem telemetria e comando manual] | Dono do projeto | Antes da fase 3 |
