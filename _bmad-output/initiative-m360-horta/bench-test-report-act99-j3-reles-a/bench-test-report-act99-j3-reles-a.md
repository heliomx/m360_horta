---
title: "Relatório de bancada — M360-ACT (Nó 99, LoRa) · conector J3 RELES-A, failsafe, MUX e reed"
template: bench-test-report
version: 1.0.0
status: final
created: "2026-12-16"
updated: "2026-12-16"
sources:
  - hardware/m360-act/M360-ACT.kicad_sch (netlist exportada com kicad-cli 10.0)
  - src/DRY/horta/nos/99nodeReles/99nodeReles.cpp
  - src/DRY/horta/nos/99nodeReles/sensorDrivers.h
  - src/DRY/horta/nos/99nodeReles/sensorDrivers.cpp
  - lib/M360-DRY/src/M360Node.cpp
  - src/DRY/horta/inventario.md (§7, Nó 99)
  - src/DRY/horta/platformio.ini (env act_99_lora)
  - include/M360Credentials.h (somente host/porta do broker)
  - .claude/skills/m360-agent-bench-qa/scripts/audit_contracts.py (saída da execução)
  - Capturas seriais e MQTT da sessão em evidencias/ (ver Evidências)
companions:
  - evidencias/
---

# Relatório de bancada — M360-ACT (Nó 99, LoRa) · conector J3 RELES-A, failsafe, MUX e reed

## Table of Contents

- [Summary](#summary) — veredito, escopo e pendências em quatro linhas
- [Scope and target](#scope-and-target) — placa, firmware, commit e critérios
- [Environment and instruments](#environment-and-instruments) — bancada, portas, broker e alimentação
- [Physical and electrical checks](#physical-and-electrical-checks) — +5 V, boot, canais 31–36 no J3, reed
- [Contract parity audit](#contract-parity-audit) — netlist, firmware, inventário e Node-RED
- [Failsafe and edge cases](#failsafe-and-edge-cases) — 600 s, 120 s, sem rearme, exclusão do MUX, comandos externos
- [Rollback plan](#rollback-plan) — por que não se aplica nesta rodada
- [Verdict](#verdict) — GO CONDICIONADO e condições numeradas
- [Open questions](#open-questions) — o que falta decidir

## Summary

**Veredito: GO CONDICIONADO** para o conector J3 (RELES-A, children 31–36) da M360-ACT com firmware `act_99_lora`.

- **Aprovado com medição:** os seis canais do J3 respondem no conector; nenhum relé liga no boot; o MUX só deixa um canal ligado e avisa o desligamento do anterior antes de confirmar o novo; os failsafes de 600 s e de 120 s disparam no prazo; um ON repetido não renova o prazo; o reed refaz a ligação com a rede sem reiniciar e sem mexer nos relés.
- **Corrigido durante a sessão:** os pinos A4 (reed) e A5 (`/OE_N` do buffer) do Pro Mini estavam **sem solda**. Com isso o firmware confirmava "ligado", mas nada chegava ao conector.
- **Pendências:** dois ajustes de firmware de menor gravidade, já encaminhados, e o roteiro de rollback, que só vale se a ACT for para a estufa (não há troca prevista). Os comandos MQTT externos vieram do Node-RED, e o teste do J4 foi dispensado.

## Scope and target

| Item | Valor |
|---|---|
| Placa | M360-ACT (Pro Mini 16 MHz + mezanino RFM95W) — esquemático `hardware/m360-act/M360-ACT.kicad_sch` |
| Firmware | `99nodeReles` com `-D NODE99_BOARD_ACT`, env `act_99_lora`, sketch `NodeReles [ON]` 2.0.0, MySensors 2.3.2 |
| Commit do repositório | `43f690f` (HEAD em 2026-12-16). Último commit que alterou o firmware do Nó 99 ou o esquemático da ACT: `08cb806` (2026-10-17) |
| Binário gravado | `act_99_lora` do commit `43f690f`, conforme registro do usuário (a placa não foi regravada nesta sessão) |
| Rede | LoRa 915 MHz, gateway com CAR `0002` (bancada), UF `DF`, Nó 99 ligado direto ao gateway (`PAR=0, DIS=1`) |
| Dentro do escopo | Children **31–36** pelo J3; boot sem relé ligado; exclusão do MUX; failsafe de 600 s e 120 s; ausência de rearme; repareamento pelo reed (SW1/A4) |
| Fora do escopo | J4 RELES-B (children 37, 38, 39); vazão (child 21); placa de relés real com carga; serial da M360-LP |
| Critérios | SM-7 (bancada física) e FRs P0 de atuação segura: FR-9, FR-10, FR-11, FR-25, FR-31, FR-32, FR-34 |

## Environment and instruments

| Item | Configuração |
|---|---|
| Gateway | ESP8266 em **COM5**, publicando em `m360/DF/0002/...` |
| Nó atuador | M360-ACT em **COM4**, 115200 baud |
| Nó sensor | M360-LP (Nó 1, `LP-Solo3dA` 3.0.0) chegou ao gateway pelo rádio; sua serial em **COM7 ficou muda** (fiação TX/RX) — não afeta este relatório |
| Captura | Script Python (`pyserial` + `paho-mqtt`) com linha do tempo única em ms; abre as portas com DTR/RTS em baixo para não resetar as placas |
| Broker | `<broker>:1883` (endereço omitido; está em `include/M360Credentials.h`, fora do git), o mesmo do gateway; sem autenticação; leitura em `m360/DF/0002/out/#` e publicação em `.../in/99/{child}/1/0/2` com valor bruto `"1"`/`"0"` |
| Saídas medidas | Fios soltos no RJ45 do J3, **sem placa de relés**. Multímetro entre o pino 7 (+5 V, ponta +) e o fio do canal (ponta −): ≈ 5 V = acionado |
| Alimentação | **Fonte de 5,0 V no J1** depois das 16:4x. Antes disso, a placa foi alimentada só pelo VCC do adaptador USB-serial (ver checagens) |
| Trava elétrica | Confirmada pelo usuário: contatos só no multímetro, sem rede AC nem cargas hidráulicas. VCC do adaptador USB-serial **retirado com o J1 ligado**, confirmado pelo usuário: a partir daí a placa ficou só com a fonte do J1, sem reiniciar. A leitura de VCC do child 255 caiu de 4,7 V para 3,4 V, o que é coerente com isso |
| MCP `node-red` | Desconectado durante toda a sessão; não houve leitura de fluxos |

Por que o +5 V do RJ45 sai só do J1: a netlist mostra `J1 ("5V do quadro") → Q1 (proteção de polaridade) → F1 (500 mA) → /+5V`, que alimenta o buffer U2 (74HCT244), o MUX U3 (CD74HC4067) e o pino 7 do J3. O Pro Mini funciona com os 3,3 V do regulador U1 (ME6211), a mesma linha do VCC do adaptador.

## Physical and electrical checks

| Item | Critério | Medido | Evidência | Status |
|---|---|---|---|---|
| +5 V no J3 (pino 7 contra o 8) | 4,8 a 5,0 V | **≈ 2 V** com a placa alimentada só pelo adaptador; **4,8 a 5,0 V** com 5 V no J1 | multímetro, 16:3x e 17:2x | ✅ com J1 |
| Boot sem relé ligado (P0) | Nenhum `V_STATUS=1` e nenhuma saída acionada no boot | 4 boots (13:47, 15:26, 15:59, 16:48) sem envio de estado de relé; nenhum clique | `cap_boot.log`, `cap_boot2.log`, `relay_test.log` | ✅ |
| Solda dos pinos A4 e A5 do Pro Mini | Pinos soldados | **Sem solda.** Corrigido pelo usuário às ~17:15 | inspeção visual | ✅ corrigido |
| Canal 31 no J3 (pino **1**) | ≈ 5 V entre o pino 7 e o pino 1 com ON; cai com OFF | 5 V ON; 0 V OFF | multímetro + eco às 17:20 e 17:23 | ✅ |
| Canal 32 no J3 (pino **2**) | ≈ 5 V com ON | 5 V | multímetro + eco às 17:24 | ✅ |
| Canal 33 no J3 (pino **3**) | ≈ 5 V com ON | 5 V | multímetro + eco às 17:25 | ✅ |
| Canal 34 no J3 (pino **6**) | ≈ 5 V com ON | 5 V | multímetro + eco às 17:27 | ✅ |
| Canal 35 no J3 (pino **4**) | ≈ 5 V com ON | 5 V | multímetro + eco às 17:28 | ✅ |
| Canal 36 no J3 (pino **5**) | ≈ 5 V com ON | 5 V | multímetro + eco às 17:29 | ✅ |
| Canais não selecionados | Sem nível baixo (não acionam módulo) | ≈ 2 V entre o pino 7 e o fio: fio solto, MUX aberto | multímetro | ✅ — ressalva: o teste com 1 kΩ, imitando a entrada de um módulo, não foi feito |
| Contato do reed (SW1 → A4) | ≈ 3,3 V sem ímã, ≈ 0 V com ímã | 3,3 V / 0 V | multímetro | ✅ |
| Reed com ímã apoiado | `REED:REPAREAR` em ~3 s, dois toques seguidos | 2 de 2 (17:43:33 e 17:44:00) | `cap_reed3.log` | ✅ |
| Reed com ímã segurado na mão | Disparo confiável | 1 de 4 | `reed.stdout`, `reed2.stdout` | ⚠️ |

**Como o defeito de montagem se apresentou.** Com o A5 sem solda, o resistor R2 segurava o `/OE` do buffer em nível alto, que é o estado seguro de boot. Os resistores R7 a R10 levavam o MUX ao canal 0, e o R11 puxava o pino 1 para +5 V. O firmware recebia o comando e respondia "ligado" com eco correto, mas o conector ficava parado. A proteção de boot funcionou como projetada: **com o pino solto, nenhum relé liga.** A falha só aparece se alguém medir a saída física.

## Contract parity audit

| Camada | Children 31–36 | Resultado |
|---|---|---|
| Netlist do esquemático | `REL_CH0..CH5` → J3 pinos **1, 2, 3, 6, 4, 5**; `REL_CH6` (37), `REL_NFT` (38) e `REL_OXI` (39) → J4 | Referência |
| Firmware (`sensorDrivers.h`) | 31–37 = MUX C0–C6; 38 = A0; 39 = A1 | ✅ igual à netlist |
| Firmware (apresentação no ar) | `Sol.CanteiroA/B/C`, `Perist.SuplA/SuplB`, `Perist.pH+/pH-`, `BombaNFT`, `BombaOxi`, todos `S_BINARY` | ✅ |
| `inventario.md` §7 | Mesmos rótulos, `S_BINARY` / `V_STATUS`, MUX C0–C6, A0, A1; failsafe 600 s (31–33), 120 s (34–37), sem limite (38–39) | ✅ igual ao firmware |
| `flows.json` | O auditor encontrou referências do Nó 99 aos children 31, 32, 33, 38 e 39 | ✅ sem divergência |
| Auditoria automática | `audit_contracts.py`: `drift_findings: []`, `ok: true` | ✅ |

Limitações desta auditoria:
- O auditor não leu o `.cpp` do Nó 99 (`firmware_files` cobre só os Nós 1 e 2). A paridade do Nó 99 acima foi conferida à mão.
- A ordem física dos pinos 4, 5 e 6 do J3 (CH3 no pino 6) não está escrita no `inventario.md`. O `esquema_eletrico.md` do Nó 99 também não registra a pinagem do RJ45: só cita o par marrom do 5 V do opto (busca por `J3`, `RJ45` e `RELES-A`).

## Failsafe and edge cases

| Item | Critério | Medido | Evidência | Status |
|---|---|---|---|---|
| Failsafe de 600 s, solenoide (P0) | Desliga sozinho e envia `V_STATUS=0` | ON em 74 732 ms; `FAILSAFE OFF child 31` em 674 927 ms = **600,195 s** | `cap_failsafe31.log` 16:15:38 | ✅ |
| Sem rearme (P0) | ON repetido não renova o prazo | 2 ON repetidos (16:11:52 e 16:15:31) ignorados; disparo no prazo do 1º ON | idem + [99nodeReles.cpp:197](../../../src/DRY/horta/nos/99nodeReles/99nodeReles.cpp#L197) | ✅ |
| Failsafe de 120 s, peristáltica (P0) | Desliga sozinho | ON em 828 419 ms; OFF em 948 426 ms = **120,0 s**; pino 5 caiu para 0 V às 17:31 | `step36.stdout` + multímetro | ✅ |
| Exclusão do MUX (P0) | Ligar um canal desliga o anterior; eco `0` do anterior antes do `1` do novo | 4 de 4 trocas (32→33, 33→34, 34→35, 35→36), com `MUX preempcao OFF child N` | `relay_test.log` 17:25–17:29 | ✅ |
| Confirmação pelo eco de aplicação | Eco `ack=0` igual ao valor enviado | 310 a 412 ms em todos os comandos aceitos | `relay_test.log` | ✅ |
| Comando com o nó ainda em boot | Falha visível, sem fingir entrega | `st=NACK` → evento `command_send_failed` (15:59:59) | `relay_test.log` | ✅ |
| Repareamento pelo reed | Sem reboot; nenhum estado de relé reenviado; failsafe preservado | Relógio contínuo; só apresentações (`c=0`); pino 1 em 5 V o tempo todo | `reed.stdout`, `cap_reed3.log` + multímetro | ✅ |
| Retransmissão duplicada no LoRa | Um eco por comando | 1 eco duplicado em toda a sessão (16:29:27), mesmo valor | `relay_test.log` | ✅ inofensivo, registrado |
| **Bancada isolada** | Só o teste publica em `m360/DF/0002/in` | **Comandos de outra origem**: `"0"` no 31 (16:11:52), `"0"` no 32 (16:14:31), `"1"` no 31 (16:15:31, 16:15:56, 16:16:22, 16:16:25), outro no 31 (17:04:16, valor não registrado) | `relay_test.log`, `cap_failsafe31.log`, `step_diag3.stdout` | ⚠️ origem identificada: Node-RED |
| Telemetria de bateria na ACT com fonte fixa | Não indicar bateria fraca falsa | child 255 informa `3.4 V / 29 %` | `relay_test.log` 17:25:36 | ⚠️ |
| Queda de broker, internet e perda de pulso de vazão | — | Não testado | — | ⏳ fora do escopo |

O comando externo das 16:15:56 abriu um novo prazo legítimo de failsafe, porque o canal já tinha sido desligado pelo failsafe às 16:15:38. Ou seja, o Node-RED **ligou uma solenoide da bancada sem ninguém pedir no teste**. O usuário confirmou que **todos esses comandos externos vieram do Node-RED**. Em retestes de atuação no `0002`, os fluxos que atuam nesse CAR precisam estar pausados, ou os comandos deles entram como ruído nas evidências.

## Rollback plan

Não se aplica a esta rodada: foi um teste de bancada, sem troca em campo e sem placa em produção. Nada foi regravado nem alterado no Node-RED.

Antes de instalar a M360-ACT na estufa no lugar do Nó 99 em Nano, é preciso **escrever e testar um roteiro de rollback**: religar o Nano `nano_99reles`, conferir CAR e canal de rádio, e repetir o eco de um child. Esse roteiro é condição de liberação (ver Verdict, condição aberta 2).

**Decisão do usuário em 2026-12-16:** a M360-ACT **não** será instalada na estufa por enquanto; a estufa continua com o Nó 99 no Nano e rádio nRF24 (gateway `0001`). O roteiro fica pendente até que a troca seja planejada, e deve cobrir também a mudança de rádio (LoRa ↔ nRF24) e de gateway.

## Verdict

**GO CONDICIONADO** para o conector J3 (children 31–36) da M360-ACT com `act_99_lora`.

Todos os FRs P0 testados passaram com medição física e log: boot sem relé, exclusão do MUX com eco prévio, failsafe de 600 s e de 120 s, ausência de rearme e confirmação pelo eco de aplicação. A falha de saída física tinha causa de montagem (A4 e A5 sem solda), foi corrigida e testada de novo nos seis canais.

**Condições abertas para virar GO:**

1. **Firmware, não P0** — encaminhado ao **Firmware M360** pelo registro de pendências `deferred-work.md` em 2026-12-16:
   - reed: tolerar aberturas curtas do contato durante os 3 s, para o ímã segurado na mão disparar de forma confiável;
   - child 255 na ACT com fonte fixa: não informar porcentagem de bateria (`29 %`), para não gerar alerta falso no Node-RED.
2. **Roteiro de rollback** para o Nano — **só se a troca em campo for planejada** (ver Rollback plan). Hoje não há troca prevista.

**Condições resolvidas em 2026-12-16, por decisão do usuário:**

- **Comandos externos no `0002`:** origem identificada — **Node-RED**. Fica a regra de pausar os fluxos que atuam no `0002` durante retestes de atuação.
- **J4 (RELES-B, children 37–39):** teste **dispensado** pelo usuário nesta rodada.
- **Roteiro SM-7:** incluídas a inspeção de solda de todos os pinos do Pro Mini (em especial A4 e A5) e a medição do +5 V no RJ45 antes de qualquer teste de relé, em `.claude/skills/m360-agent-bench-qa/references/bench-and-field-qa.md` §1.

## Open questions

- **Serial da M360-LP na COM7:** investigar a fiação TX/RX antes da rodada da LP.

### Evidências

Todos os arquivos estão em [evidencias/](evidencias/), ao lado deste relatório. Os horários são do relógio do PC.

| Arquivo | Conteúdo |
|---|---|
| [cap_ident.log](evidencias/cap_ident.log), [cap_boot.log](evidencias/cap_boot.log) | Identificação das portas e boot da ACT e da LP (13:45–13:49) |
| [cap_boot2.log](evidencias/cap_boot2.log) | Boot da ACT com o RJ45 no J3 (15:26) |
| [relay_test.log](evidencias/relay_test.log) | Todos os passos de comando e eco, do 31 ao 36 |
| [cap_failsafe31.log](evidencias/cap_failsafe31.log) | Failsafe de 600 s, sem rearme e comandos externos (16:12–16:17) |
| [step_diag.stdout](evidencias/step_diag.stdout), [step_diag2.stdout](evidencias/step_diag2.stdout), [step_diag3.stdout](evidencias/step_diag3.stdout) | Diagnóstico do +5 V em 2 V e resets durante a medição |
| [step36.stdout](evidencias/step36.stdout) | Failsafe de 120 s do child 36 |
| [reed.stdout](evidencias/reed.stdout), [reed2.stdout](evidencias/reed2.stdout), [cap_reed3.log](evidencias/cap_reed3.log) | Três rodadas do reed |
| [act.net](evidencias/act.net) | Netlist da M360-ACT exportada pelo `kicad-cli` |
| [multicap.py](evidencias/multicap.py), [relay_step.py](evidencias/relay_step.py) | Scripts de captura e de passo de relé usados na sessão (CAR fixo em `0002`; recusam `0001`) |
