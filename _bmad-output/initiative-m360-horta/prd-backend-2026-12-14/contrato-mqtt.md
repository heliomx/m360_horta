---
title: "Contrato MQTT entre gateway M360 e backend"
template: api-design
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
sources:
  - lib/M360-DRY/src/M360Translator.cpp, M360MQTT.cpp (gateway)
  - src/DRY/horta/inventario.md §8, §8.0, §8.1
  - CLAUDE.md (Armadilhas Críticas)
  - src/DRY/horta/nodered/flows.json (Decodificador Nativo, Sincronizador ACK)
  - docs/especificacao-backend-m360.md v1.3 §2.2, §2.3
---

# Contrato MQTT entre gateway M360 e backend

## Table of Contents

- [Consumers and use cases](#consumers-and-use-cases) — quem publica, quem assina
- [Auth, tenancy and rate limits](#auth-tenancy-and-rate-limits) — credenciais, ACL por prefixo, volume
- [Resources, endpoints and events](#resources-endpoints-and-events) — tópicos de saída e de entrada, eventos, heartbeat
- [Errors and edge cases](#errors-and-edge-cases) — rejeições do gateway, ACK de transporte, duplicatas
- [Versioning and lifecycle](#versioning-and-lifecycle) — campo `schema`, o que quebra
- [Contract testing and sandbox](#contract-testing-and-sandbox) — vetores, simulador
- [Open questions](#open-questions)

## Consumers and use cases

O contrato é o que o firmware do gateway (`lib/M360-DRY`) já publica e aceita. O backend se adapta a ele; nenhuma mudança de firmware é pré-requisito do MVP.

| Lado | Publica | Assina |
|---|---|---|
| **Gateway** (um por instalação) | `{p}/out/...`, `{p}/out`, `{p}/out/events`, `{p}/gateway/status` | `{p}/in/#` |
| **Backend** | `{p}/in/...` (só o despachante); tópico de posse (AD-6) | `m360/+/+/out/#`, `m360/+/+/gateway/status`, `m360/+/+/in/#` (auditoria) |
| **Node-RED** (até a fase 7) | `{p}/in/...` | o mesmo que o backend |

`{p}` = `m360/{UF}/{CAR}`. Em produção: `m360/DF/0001` (estufa, nRF24) e `m360/DF/0002` (LoRa). `m360/DF/0000` não pertence a nenhuma rede: é gateway gravado sem passar pelo portal.

Tudo é assíncrono. Não há requisição e resposta no broker: a "resposta" a um comando é o **eco de aplicação** que o nó publica como telemetria comum.

## Auth, tenancy and rate limits

- **Broker:** `mqtt.viridiotech.com.br:1883`, sem TLS, usuário e senha. TLS quando disponível (RNF-08).
- **Credencial de serviço do backend:** lê `m360/+/+/#` e publica em qualquer `{p}/in/#`.
- **Credencial por gateway:** ACL restrita a `m360/{UF}/{CAR}/#` (RF-PRV-07). Requisito de implantação, conferido no checklist C2. [ASSUMPTION: a ACL ainda não existe no broker de produção]
- **Isolamento:** a instalação é o prefixo. Os `nodeId` 1–254 se repetem entre instalações; toda chave do backend é `(instalação, nodeId)`.
- **QoS:** 1 nas assinaturas. Sessão persistente (`clean_session = false`) para não perder eco durante uma reconexão (RNF-10).
- **Retenção:** proibido `retain` em `{p}/in/#`. Um comando retido religaria o relé a cada reconexão do gateway (AD-4).
- **Volume:** menos de 1 mensagem/s por instalação. O gateway publica heartbeat a cada 60 s. O Nó 99 `[ON]` reporta a cada minuto quando o valor muda.

## Resources, endpoints and events

### Saída do gateway (backend consome)

| Tópico | Segmentos | Payload | Conteúdo |
|---|---:|---|---|
| `{p}/out/{node}/{child}/{cmd}/{ack}/{type}` | 9 | valor bruto (texto) | Telemetria, apresentação, internas, ecos de atuação |
| `{p}/out` | 4 | JSON | Heartbeat do gateway; no modo alternativo, envelope `{nodeId, sensorId, command, ack, type, payload}` |
| `{p}/out/events` | 5 | JSON | Eventos de transporte e de validação |
| `{p}/gateway/status` | 5 | JSON | Métricas MQTT (`type: "mqtt_metrics"`) |

**O tipo de mensagem sai do número de segmentos, nunca do conteúdo.**

| `cmd` | Nome | O que o backend faz |
|---:|---|---|
| 0 | `C_PRESENTATION` | Registro: child 255 com `type 17/18` zera a tabela; outro child grava `S_*` e rótulo |
| 1 | `C_SET` | Leitura (se `ack = 0` e numérica) ou eco de atuação (`type 2`) |
| 2 | `C_REQ` | Não esperado na saída |
| 3 | `C_INTERNAL` | `type 0` bateria %, `11` sketch, `12` versão, `22` heartbeat, `32/33` sono |

| `ack` | Significado |
|---:|---|
| 0 | Mensagem do nó |
| 1 | **ACK de transporte fabricado pelo gateway** (`publishTransportAck()`). Prova só que o próximo salto respondeu, e pode vir do repetidor. Nunca confirma, nunca grava estado (INV-1) |

**Children reservados** em todo nó (AD-11): 253 debug remoto (`V_TEXT` 47, ≤ 24 caracteres: `P:<pai> D:<dist> R:<S/N>`, `REJOIN`, `REJOIN:OK`), 254 intervalo em minutos (`V_VAR1` 24), 255 bateria em volts (`V_VOLTAGE` 38).

**Heartbeat** em `{p}/out`:

```json
{"nodeId":0,"command":3,"type":22,"event":"heartbeat","uptime":12345,"rssi":-61,
 "wifiRssi":-61,"ip":"192.168.0.50","version":"x.y.z","source":"gateway"}
```

`timestamp` e `uptime` são **segundos desde o boot**. Uptime menor que o anterior = reboot do gateway.

**Eventos** em `{p}/out/events`: `{event, nodeId, timestamp (uptime), rssi, details?}`.

| Evento | Quando | O backend |
|---|---|---|
| `gateway_presented` | Boot do gateway | Registra |
| `node_discovered`, `node_reconnected`, `node_lost` | Registro do gateway com timeout **fixo** | Evidência; não alerta (AD-8, CB-17) |
| `node_presentation`, `child_presentation`, `node_sketch_name`, `node_sketch_version` | Apresentação | Registra |
| `node_registration_request`, `node_config_request`, `node_heartbeat` | Protocolo MySensors | Registra |
| `command_rejected` | `Translator::validate()` recusou o comando | Comando em voo vai a `REJEITADO` com `details` |
| `command_send_failed` | O rádio não entregou ao próximo salto | Conta como tentativa falha |
| `factory_reset` | Reset de fábrica (ímã ou portal); **última** mensagem do prefixo | Gateway `RESETADO`; suprime o offline seguinte |

### Entrada do gateway (backend produz)

```
tópico:  {p}/in/{node}/{child}/{cmd}/0/{type}
payload: valor bruto (texto), ≤ 25 bytes
```

| Comando do backend | Tópico | Payload | Confirmação |
|---|---|---|---|
| `atuar(node, child, v)` | `in/{node}/{child}/1/0/2` | `"0"` ou `"1"` | Eco `out/{node}/{child}/1/0/2` com payload igual |
| `ler(node, child)` | `in/{node}/{child}/2/0/{type}` | vazio | Nenhuma; atuador não responde a `C_REQ` |
| `represent(node)` | `in/{node}/0/1/0/48` | `REPRESENT` | Nenhuma; a rajada de apresentação chega |
| `force_update(node)` | `in/{node}/0/1/0/48` | `FORCE_UPDATE` | Nenhuma; sensores e bateria reenviados, atuadores não |
| `debug_net(node)` | `in/{node}/0/1/0/48` | `DEBUG_NET` | Resposta no child 253 |
| `set_interval(node, m)` | `in/{node}/254/1/0/24` | `"1"`..`"1440"` | Leitura do child 254 (`CONFIRMADO` ou `DIVERGENTE`) |

Exemplo, ligar a Solenóide A na estufa:

```
m360/DF/0001/in/99/31/1/0/2   →   1
```

```mermaid
sequenceDiagram
  participant BE as Backend (despachante)
  participant BR as Broker
  participant GW as Gateway
  participant N as Nó 99
  BE->>BR: in/99/32/1/0/2 = "1"
  BR->>GW: comando
  GW->>GW: validate()
  alt inválido
    GW->>BR: out/events command_rejected
  else válido
    GW->>N: send(msg, false)
    GW->>BR: out/99/32/1/1/2 = "1" (ack=1, transporte)
    N->>N: MUX desliga canal 31, liga 32
    N->>GW: eco 31 = "0" (preempção)
    N->>GW: eco 32 = "1"
    GW->>BR: out/99/31/1/0/2 = "0"
    GW->>BR: out/99/32/1/0/2 = "1"
    BR->>BE: eco → CONFIRMADO
  end
```

**Nó 255.** O gateway aceita `in/255/...`, mas o broadcast `C_SET` falha no nRF24 e no LoRa ninguém responde, e `presentNode()` só roda para mensagem endereçada ao nó (MySensors 2.3.2). O backend nunca publica para o nó 255: `represent` da rede vira um unicast por nó (RF-CMD-14).

## Errors and edge cases

**Validação que o gateway aplica**, e que o backend espelha antes de publicar (`Translator::validate()`):

| Regra | Rejeição |
|---|---|
| Exatamente 8 barras | Tópico truncado ou com nível extra |
| Segmentos numéricos | `atoi("xx")` virava 0 e o comando sumia |
| `cmd ∈ {1, 2, 3}` | — |
| `node`, `child`, `type` em 0..255 | — |
| Payload ≤ 25 bytes | `MyMessage::set()` truncava em silêncio |
| `C_SET`/`V_STATUS` só `"0"` ou `"1"` | `getBool()` faz `atoi()`: qualquer outro valor **desliga** o relé |

Rejeição do backend vira `REJEITADO` com motivo, sem publicar. Rejeição do gateway chega como `command_rejected` em `out/events`.

**Casos que o backend precisa tratar:**

| Caso | Tratamento |
|---|---|
| Eco de preempção (`31 = 0` antes de `32 = 1`) | Estado real do 31; fecha a rega dele (RF-CMD-11) |
| Eco não solicitado `= 0` | Failsafe ou preempção; `actuator_unsolicited_off` |
| Eco de outra instalação com o mesmo `nodeId` | Ignorado para confirmação (INV-1) |
| ON repetido para child já ligado | O nó ecoa e **não rearma** o failsafe |
| Comando em `in/#` que o backend não publicou | Registrado como externo; o eco dele não é "não solicitado" (AD-3) |
| Mensagem entregue de fila depois de reconexão | Marcada como atrasada; fora da cadência e do volume (AD-17) |
| Envelope JSON em `{p}/out` com `direction: 'ack'` | Mesmo que `ack = 1` |
| Payload de apresentação (rótulo) em `C_SET` | Nunca vira leitura (`NaN`) |
| Nó LP dormindo | Caixa postal; só uma leitura do próprio nó abre a janela (RF-CMD-09) |

## Versioning and lifecycle

- O formato nativo de 9 segmentos é estável. Mudar a ordem dos segmentos é quebra e exige mudar o gateway, o Node-RED e o backend juntos.
- Heartbeat, `gateway/status` e eventos ganham o campo `schema` versionado antes do épico 10 (AD-4). Sem `schema`, o backend assume a versão 1, que é este documento.
- Campo novo em JSON é aditivo. O backend ignora campo desconhecido.
- Evento novo em `out/events` é aditivo. O backend persiste e não alerta até haver regra para ele.
- Previstos no firmware, e fora do MVP: `radioChannel` no heartbeat (épico 9), `SET_RADIO:<k>` como `V_CUSTOM` no child 0, e o ID do chip no heartbeat para detectar `gateway_conflict` (AD-13).

## Contract testing and sandbox

- **Vetores de validação** (AD-4): um arquivo único `(tópico, payload, resultado)` usado pelos testes da lib e pela CI do backend. Previsto em `test/vectors/`, ainda não criado.
- **Simulador de nó** (requisitos §12.1): emula gateway, Nó 99 e um nó LP no broker local. Reproduz eco, ACK de transporte antes do eco, preempção do MUX, failsafe de 600/120 s, sono LP, rejeição de payload, heartbeat e reboot.
- **Teste de contrato com o inventário** (AD-1): a CI compara child, `S_*`, `V_*`, grupo e failsafe do `inventario.md` com a configuração do backend.
- **Testes herdados do Node-RED:** os 53 testes de `src/DRY/horta/nodered/tools/` descrevem entradas e saídas MQTT reais. Portá-los como vetores é a medida do OKR-4.
- Não há `asyncapi.yaml` no MVP. [ASSUMPTION: um documento AsyncAPI só vale quando houver um segundo consumidor do contrato além do backend]

## Open questions

| ID | Pergunta | Dono | Quando |
|---|---|---|---|
| OQ-M1 | ACL por prefixo no broker de produção: existe? | Dono do projeto | Antes do épico 10 |
| OQ-M2 | O tópico de posse do `mux99` (AD-6): nome e formato | Épico 4 (história 4.5) | Antes da fase 3 |
| OQ-M3 | TLS no broker | Dono do projeto | Antes de expor fora do servidor |
