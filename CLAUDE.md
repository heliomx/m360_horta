# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projeto
Sistema IoT de monitoramento agrícola M360 Horta.  
**Plataforma:** PlatformIO · Arduino/AVR · MySensors (rádio por rede: nRF24L01+ na estufa; RFM95W 915 MHz para redes LoRa novas) · ESP8266  
**Arquitetura:** Monorepo com dois sub-projetos agregados por `extra_configs`:
- **Horta** — gateway em `src/DRY/horta/gateway/`, nós em `src/DRY/horta/nos/`
- **Kit Hélio** — gateway em `src/DRY/kit-helio/gateway/`, nós em `src/DRY/kit-helio/nos/`

O `platformio.ini` da raiz define `src_dir = .`, portanto todo `build_src_filter`
parte de `src/DRY/...`. Os envs da Horta vivem no `platformio.ini` de cada propriedade
(`src/DRY/horta/cars/<UF>-<CAR>/`); os do Kit Hélio, no `platformio.ini` do sub-projeto.

---

## Comandos PlatformIO

```bash
# Build de um ambiente específico
pio run -e <env>

# Flash (build + upload)
pio run -e <env> -t upload

# Monitor serial
pio device monitor -e <env>

# Build + upload + monitor em sequência
pio run -e <env> -t upload && pio device monitor -e <env>

# Análise estática da lib M360-DRY (deve ser executado antes de todo commit na lib)
pio check -e check_m360_dry

# Build de todos os envs padrão
pio run
```

### Ambientes disponíveis

Desde 2026-12-18, **uma pasta por propriedade (CAR)**: os envs da Horta ficam em
`src/DRY/horta/cars/<UF>-<CAR>/platformio.ini` (hoje `DF-0001`, a estufa; `DF-0002`, LoRa; e `DF-0003`, "Horta Daí", LoRa em 918,4 MHz),
junto com a cópia própria dos `nodeConfig.h` de cada nó (`no<NN>/`). `src/DRY/horta/platformio.ini`
guarda só o compartilhado (rádios, `[common]`, bases de placa). Kit Hélio: `src/DRY/kit-helio/platformio.ini`.
Nome do env: `<placa><nó>_<CAR>[_variante]`, com `_lora` no fim em rede LoRa.

**Rádio por CAR:** cada CAR (propriedade) tem um rádio só, para o gateway e todos os nós.
Ao implantar um CAR novo, **perguntar ao usuário se será nRF24 ou LoRa** antes de criar
env ou gravar placa. Todo env LoRa (`${lora_net.flags}`) termina em `_lora`; sem sufixo é
nRF24. O mapa CAR → rádio → envs está em `src/DRY/horta/inventario.md` §1.1 e §1.2, e a
versão apresentada pelo firmware leva o rádio (`2.0.0-nrf24` / `2.0.0-lora`).

| `env`                       | Hardware                    | Porta | Nó |
|-----------------------------|-----------------------------|-------|----|
| `d1gw_0001`           | ESP8266 D1 Mini             | COM5  | 0 (Gateway Horta) |
| `gw_0001`                | ESP8266 D1 Mini na M360-GW  | COM5  | 0 (Gateway Horta, placa nova) |
| `d1gw_0002_lora`      | ESP8266 D1 Mini + RFM95W    | COM5  | 0 (Gateway LoRa `0002`, protótipo; fora de `default_envs`) |
| `gw_0002_lora`           | ESP8266 D1 Mini na M360-GW + RFM95W | COM5 | 0 (Gateway LoRa, placa nova; fora de `default_envs`) |
| `lp01_0001`                     | M360-LP (Pro Mini 3,3 V)    | —     | 1  |
| `lp02_0001`                     | M360-LP (Pro Mini 3,3 V)    | —     | 2  |
| `lp01_0002_lora`                | M360-LP (Pro Mini 16 MHz ÷ 2) + RFM95W | — | 1 (rede LoRa `0002`; fora de `default_envs`) |
| `nano01_0001`         | Arduino Nano (5V)           | —     | 1  |
| `promini01_0001`      | Arduino Pro Mini (5V/16MHz) | —     | 1  |
| `nano02_0001`         | Arduino Nano (5V)           | —     | 2  |
| `promini04_0001`  | Arduino Pro Mini (5V/16MHz) | —     | 4  |
| `nano99_0001`              | Arduino Nano (5V)           | —     | 99 |
| `nano99_0001_rep`          | Arduino Nano (5V)           | —     | 99 (repeater) |
| `nano99_0001_diag`         | Arduino Nano (5V)           | COM10 | 99 (diagnóstico, `NODE99_HEALTH_LOG`) |
| `act99_0001`                    | M360-ACT (Pro Mini 3,3 V)   | —     | 99 (sem DHT) |
| `act99_0001_rep`                | M360-ACT (Pro Mini 3,3 V)   | —     | 99 (repeater, sem DHT) |
| `act99_0002_lora`               | M360-ACT (Pro Mini 16 MHz) + RFM95W | COM15 | 99 (rede LoRa `0002`, sem DHT; fora de `default_envs`) |
| `gw_0003_lora`                  | ESP8266 D1 Mini na M360-GW + RFM95W | COM5 | 0 (Gateway LoRa `0003` "Horta Daí", 918,4 MHz; fora de `default_envs`) |
| `lp01_0003_lora`                | M360-LP (Pro Mini 3,3 V) + RFM95W | — | 1 (rede `0003`: 7 sondas, DHT11, DS18B20; fora de `default_envs`) |
| `act99_0003_lora`               | M360-ACT (Pro Mini 3,3 V) + RFM95W | — | 99 (rede `0003`: solo-gotejamento, 4 setores sem bomba; fora de `default_envs`) |
| `act99_modelo_solo`             | M360-ACT (Pro Mini 3,3 V)   | —     | 99 (modelo solo-gotejamento em `cars/_modelos/`; só compila, não gravar) |
| `d1_mini_kit_helio_gateway` | ESP8266 D1 Mini             | COM5  | 0 (Gateway Kit Hélio) |
| `pro16MHz_miniDHT`          | Arduino Pro Mini (5V/16MHz) | —     | 11 |
| `check_m360_dry`            | — (análise estática)        | —     | —  |

> Os nós **5** (Solo MUX), **13** (ZTS) e **80** (Aqua) foram removidos do
> projeto. Ver `src/DRY/horta/inventario.md`.

---

## Bootstrap de Credenciais (Gateway)

Antes de compilar o gateway, copiar e preencher:

```bash
cp include/M360Credentials.h.example include/M360Credentials.h
```

O arquivo `include/M360Credentials.h` define AP SSID/senha, WiFi STA, MQTT server/usuário/senha, UF e CAR. Está no `.gitignore`.

---

## Deploy no Node-RED (`src/DRY/horta/nodered/`)

Procedimento completo: [`src/DRY/horta/nodered/DEPLOY.md`](src/DRY/horta/nodered/DEPLOY.md).

- **Sem token.** Autenticação por usuário/senha em `%USERPROFILE%\.m360\nodered.env`
  (fora do repo, ACL só do usuário). O login gera token de curta duração só em
  memória. Nunca copiar credenciais para repo, `~/.claude.json`, chat ou commit.
- **Ferramenta única:** `python src/DRY/horta/nodered/tools/nr_deploy.py <login|backup|diff|pull|deploy>`.
  O MCP `node-red` usa o wrapper `nr-mcp-login.mjs`, que faz o mesmo login a cada início.
- **Ordem fixa:** `backup` → `diff` → (servidor à frente? `pull` e reaplicar) →
  `deploy --tab <ID>` só das abas alteradas → `diff` de confirmação → commit.
- **`deploy --all` só com pedido explícito.** Substitui config nodes (broker, dashboard, Telegram).
- **Aba Irrigação** só sobe com Nó 99 e gateway gravados com o failsafe.
- Em 2026-09-24 o servidor estava à frente do repo em todas as abas: fazer `pull` antes de editar `flows.json`.

---

## Skill Obrigatória — MySensors Node Coding & Gateway

Ao trabalhar em qualquer arquivo dentro de `src/DRY/` (nós **ou** gateway), aplicar **obrigatoriamente** os padrões definidos em:

- **Referência consolidada (SSoT):** `.agent/skills/bmad-mysensors-node-coding/SKILL.md`

---

## Regras Obrigatórias — Hardware KiCad (`hardware/`)

Ao trabalhar em qualquer arquivo dentro de `hardware/` (`.kicad_sch`, `.kicad_pcb`, `.kicad_mod`,
`.kicad_sym`, `tools/`), aplicar **obrigatoriamente**:

- **Referência consolidada (SSoT):** `.agent/skills/m360-kicad-hardware-workflow/SKILL.md`

O que não se negocia:

| Regra | Por quê |
|---|---|
| **`kicad-cli` é o juiz.** Toda edição de esquemático passa por netlist antes/depois + `hardware/tools/netdiff.py` + ERC com zero violações + comparação de campos e do bloco `lib_symbols` | O ERC **não** acusa fio que funde duas redes: o curto é eletricamente válido |
| **MCP KiCad** serve para catálogo JLCPCB, leitura e lint. Escrita em esquemático só peça a peça, lendo a rotação real no arquivo antes de desenhar fios, e `kicad-cli sch upgrade --force` depois. **Nunca `replace_schematic_component`** | Os mutadores do MCP falham em silêncio: ignoram o ângulo, gravam campos em outro componente e escrevem fora do formato canônico |
| **Busca vazia não é prova** (`grep`, `search_jlcpcb_parts`). Registrar a consulta junto da conclusão | Três conclusões erradas por padrão de busca errado em uma sessão |
| **Datasheets** que fundamentam decisões vão para `docs/datasheets/` com índice, não para pasta temporária | A próxima rodada precisa auditar sem refazer o download |
| **Placas marcadas como defasadas** não são comparadas com o esquemático; a lista "já conhecido" vive em `hardware/ARQUITETURA_FAMILIA.md` §9 | Evita achado repetido e comparação sem sentido |

---

## Regra Obrigatória — Manter o Inventário Sincronizado

Qualquer alteração de código em `src/DRY/horta/` **deve** ser refletida em
[`src/DRY/horta/inventario.md`](src/DRY/horta/inventario.md) na **mesma** entrega.
O inventário é a referência única de nós e child IDs, e o contrato com o
`flows.json` do Node-RED — se ficar defasado, comandos passam a ser descartados
em silêncio pelos nós, sem erro de compilação nem de log.

**Gatilhos que exigem atualizar o inventário:**

| Mudança no código | O que atualizar |
|---|---|
| Incluir, remover ou renumerar um `childId` | Tabela do nó + §1 (faixa de children) + §8 se for endereçado pelo Node-RED |
| Alterar `label`, `S_*`, `V_*`, `pin`, `reportIntervalMin`, `wakeOnRadio` ou `flags` | Linha correspondente na tabela do nó |
| Incluir ou remover um nó (env / `MY_NODE_ID`) | §1, seção própria do nó e Apêndice B |
| Trocar o perfil de energia | Cabeçalho da seção do nó e §1 |
| Mudar escala, unidade ou tipo do payload | §2 (tipo do payload) e §9 (escalas) |
| Alterar pinagem do nó | Coluna de pino + `esquema_eletrico.md` do nó |

**Verificação antes de entregar** — conferir que cada `childId` de
`NODE_ITEMS[]` / `nodeItems[]` aparece no inventário com o mesmo `label`,
`S_*`, `V_*` e demais atributos. Divergir aqui é o mesmo que quebrar o contrato
com o Node-RED.

Ferramenta: `python src/DRY/horta/tools/inventario_car.py` regenera
`cars/<UF>-<CAR>/inventario-gerado.md` a partir dos `firmware.elf` (o que foi de fato
compilado, `#ifdef` resolvidos), e `--check` falha se algum estiver defasado ou se um
rótulo do binário não constar do `inventario.md`. Rodar os dois antes de commitar mudança
em nó, `nodeConfig.h` ou env. O `--check` não compara `S_*`/`V_*`/pino com o `inventario.md`
escrito à mão: essa conferência continua sendo de quem edita.

> Alterar um `childId` sem atualizar o `flows.json` faz o nó **ignorar o comando
> silenciosamente** — `M360Node::handleMessage()` casa `childId` exato e não
> responde a IDs desconhecidos. O sintoma é timeout no Sincronizador ACK.

### Regras críticas do Gateway (`src/DRY/horta/gateway/`)

| Padrão proibido | Regra |
|---|---|
| Tópico MQTT como string literal | Sempre `buildTopicOut(config)` / `buildTopicIn(config)` |
| `EEPROM.put(&config)` direto | `saveConfig()` campo-a-campo com CRC |
| MQTT ou WebServer em `before()` | Exclusivos de `setup()` |
| `setupWiFi()` fora de `before()` | Exclusivo de `before()` |
| `mqttClient.loop()` em modo AP | Checar `WiFi.getMode() == WIFI_AP` primeiro |
| Lógica de infraestrutura em `libDryGatewayMqtt.cpp` | Módulo dedicado em `lib/M360-DRY/` |
| `atoi()` em segmento de tópico | `parseTopicByte()` — `atoi("xx")` vale 0 e o comando some sem rastro |
| Comando malformado descartado com `println` | `reportCommandRejected()` — publica o motivo em `.../out/events` |
| `send()` fora de `dispatchCommand()` | Ponto único: valida, envia e reporta sucesso **ou** falha |
| Montar `JsonDocument` no caminho nativo | `Translator::fromNative()` — os campos já vieram do tópico |

---

## Biblioteca M360-DRY (`lib/M360-DRY/`)

A lib canônica para nós e gateway. **Todo nó usa esta lib.** O motor legado (`node_engine`) foi removido em 2026-10-17; o código está no histórico do git, no commit `13671e7`.

### Componentes principais

| Header | Classe/Struct | Responsabilidade |
|---|---|---|
| `<M360.h>` | — | Header centralizador (importa tudo) |
| `M360Node.h` | `M360::M360Node` | Motor de ciclo de vida do nó (AVR) |
| `M360ItemDef` | struct | Definição declarativa de sensor/atuador |
| `M360PowerProfile` | enum | `M360_LOW_POWER` / `M360_ALWAYS_ON` / `M360_PASSIVE` / `M360_REPEATER` |
| `M360Gateway.h` | `M360::M360Gateway` | Orquestrador do loop do gateway (ESP8266) |
| `M360Translator.h` | `M360::Translator` | Serialização/deserialização JSON ↔ MyMessage |
| `M360Registry.h` | `M360::Registry` | Rastreamento de nós ativos e timeouts |
| `M360Config.h` | `M360::M360DeviceConfig` | Config EEPROM do gateway (offset 521+) |

### Padrão de nó com lib M360-DRY

Todo nó usa dois arquivos:

- **`<nó>/<nó>.cpp`** (direto na pasta do nó) — **Puramente declarativo.** Define `NODE_ITEMS[]`, buffers estáticos, instancia `M360Node`, implementa os 5 hooks MySensors (`before`, `presentation`, `setup`, `loop`, `receive`). Não contém leitura de hardware.
- **`sensorDrivers.h/cpp`** — **Camada física.** Implementa as leituras brutas (ADC, I2C, Modbus etc.) e é conectada ao motor via callbacks `onRead` / `onWrite`.

Estrutura mínima de um nó:

```cpp
// noX.cpp
#include <Arduino.h>
#include <MySensors.h>
#include <M360.h>
#include "sensorDrivers.h"

// Rótulos na Flash: `label` é const __FlashStringHelper*, então um literal "..."
// direto no NODE_ITEMS[] não compila. M360_LABEL() só aceita array PROGMEM.
static const char L_LABEL[] PROGMEM = "Label";

static const M360::M360ItemDef NODE_ITEMS[] = {
    { CHILD_ID, M360::M360_SENSOR, S_TEMP, V_TEMP, -1, 1, 3, M360_LABEL(L_LABEL), false, 0 },
};
static const uint8_t NODE_ITEMS_COUNT = sizeof(NODE_ITEMS) / sizeof(NODE_ITEMS[0]);

// Sem messages[]: a lib monta cada envio num único MyMessage interno (M360-DRY 2.0.0).
static float     lastValues[NODE_ITEMS_COUNT];
static uint8_t   nNoUpdates[NODE_ITEMS_COUNT];

static M360::M360Node node(NODE_ITEMS, NODE_ITEMS_COUNT, lastValues, nNoUpdates,
                           M360::M360_LOW_POWER);

namespace M360 { void powerUp() { ... } void powerDown() { ... } }

void before()       { initSensors(); }
void presentation() { node.begin(F("Nome"), F("1.0")); }
void setup()        { node.onRead(readNodeItem); node.onWrite(writeNodeItem); }
void loop()         { node.process(); }
void receive(const MyMessage& msg) { node.handleMessage(msg); }
```

### Perfis de energia

| Perfil | Modo | Uso |
|---|---|---|
| `M360_LOW_POWER` | `smartSleep()` — acorda por watchdog | Sensores de campo a bateria (Nó 04; nós LP com `LP_POWER_BATTERY`) |
| `M360_ALWAYS_ON` | Timer por `millis()`, sem sleep | Fonte fixa: Nós 01, 02 e 99 |
| `M360_PASSIVE` | `smartSleep()` — lê só sob comando | Sensores pesados (Modbus RS485) |
| `M360_REPEATER` | Igual ao `ALWAYS_ON` + `MY_REPEATER_FEATURE` no env | Nó 99 nos envs `_rep` |

> Na placa M360-LP não há `.cpp` por nó: firmware comum em `src/DRY/horta/nos/lp/` e um
> `cars/<UF>-<CAR>/no<NN>/nodeConfig.h` por nó (workflow `m360-node-factory`, Passo 0, caminho A).

---

## Arquitetura do Gateway

**Fluxo de inicialização (`before()` → `setup()` → `loop()`):**

1. `before()`: EEPROM init → `loadConfig()` → WiFi STA (config válida) **ou** WiFi AP (A0 em GND ou config inválida)
2. `setup()`: `setupWebServer()` → `setupMQTT()` (apenas modo STA) → `gateway.begin(...)`
3. `loop()`: delega tudo para `M360::M360Gateway::loop()` — WiFi reconnect, MQTT reconnect, `server.handleClient()`, LEDs, heartbeat, node timeouts

**MQTT topics:**
- Upstream (rádio → broker): com `M360_NATIVE_MQTT=1` (todos os envs de gateway hoje), `m360/{UF}/{CAR}/out/{nodeId}/{childId}/{command}/{ack}/{type}` com o valor bruto no payload. Sem a flag, envelope JSON em `m360/{UF}/{CAR}/out`
- Downstream (broker → rádio): `m360/{UF}/{CAR}/in`
- Eventos: `m360/{UF}/{CAR}/out/events`

**Modo AP / Factory Reset:**
- A0 em GND durante o boot → modo configuração (SSID: `M360-Config`, portal em `192.168.4.1`)
- Factory reset: com o gateway já no `loop()`, nos primeiros **30 s**, **afastar** o ímã/botão do A0 e **mantê-lo 3 s** → evento `factory_reset` em `.../out/events` (com o prefixo atual) → a `M360DeviceConfig` é **apagada** → restart direto no modo AP, como um gateway novo (`M360::FactoryReset`, `lib/M360-DRY/src/M360FactoryReset.h`, nos dois gateways; requisito RF-PRV-09 de `docs/especificacao-backend-m360.md`). Segurar o ímã desde o boot só abre o modo AP — é preciso soltar e aproximar de novo. O portal web também tem o botão "Restaurar padrões de fábrica" (`POST /reset`, com caixa de confirmação obrigatória), que chama o mesmo `M360::FactoryReset::trigger()`; o evento traz a origem (`reed/botao A0` ou `portal web`) e não sai em modo AP, onde não há MQTT. O portal não tem autenticação: quem alcança o IP do gateway pode reconfigurá-lo (`/save`) ou apagá-lo (`/reset`)

**LEDs de status:** Verde = WiFi+MQTT OK | Amarelo piscando = WiFi OK, sem MQTT | Vermelho piscando = sem WiFi

Pinos (`lib/M360-DRY/src/M360Leds.h`): vermelho D2, amarelo D0 e verde D1 no protótipo. Na placa
M360-GW o D1 é o DIO0 do RFM95W, e o verde sai pelo D4 (GPIO2, gate do 2N7002 Q1, ativo em HIGH
como os outros) — selecionado por `-D M360_BOARD_GW`, que só o env `gw_0001` define. A chamada
é `initLEDs(LED_RED, LED_YELLOW, LED_GREEN)`, na ordem do protótipo `(redPin, yellowPin, greenPin)`.

---

## Estrutura Relevante

```
src/DRY/
├── horta/                       Sub-projeto Horta (platformio.ini só com o compartilhado)
│   ├── cars/<UF>-<CAR>/         Uma pasta por propriedade: platformio.ini (envs) + no<NN>/nodeConfig.h
│   ├── gateway/                 libDryGatewayMqtt.cpp (usa M360::M360Gateway)
│   ├── nodered/flows.json       Fluxos Node-RED (dashboard + irrigação + ACK)
│   ├── inventario.md            Nós e child IDs — contrato com o Node-RED
│   └── nos/
│       ├── lp/                  Firmware comum da placa M360-LP (Pro Mini 3,3 V) — ver README.md
│       │   ├── lpNode.cpp       Nó declarativo único; lpPins.h, lpDrivers.h/.cpp
│       │   ├── drivers/         soilMux, dht, onewire, battery — cada um atrás de #if LP_HAS_*
│       │   └── (sem config: a de cada nó fica em cars/<UF>-<CAR>/no<NN>/)
│       ├── 01nodeSolo3dMini/    Só documentação defasada (projeto de 18 canais que não existe)
│       ├── 01nodeSolo3dNano/    Solo resistivo — 6 canais nativos no Nano (Nó 1, ON; na M360-LP usa lp/)
│       ├── 02nodeSolo3dNano/    Solo resistivo — 6 canais nativos no Nano (Nó 2, ON; na M360-LP usa lp/)
│       ├── 04noodeSolarMini/    DHT11 + DS18B20, alimentação solar (Nó 4, LOW_POWER) — fonte de clima do Node-RED
│       └── 99nodeReles/         9 atuadores (7 MUX + 2 nativos) + vazão YF-S201; DHT11 só no Nano (Nó 99, ON; Nano ou M360-ACT via NODE99_BOARD_ACT)
└── kit-helio/                   Sub-projeto Kit Hélio (platformio.ini próprio)
    ├── gateway/                 libDryGatewayMqtt.cpp
    └── nos/miniDHT/             DHT11 (Nó 11, ON)

lib/M360-DRY/             Biblioteca canônica (M360Node, M360Gateway, M360Translator…)
include/
    M360Credentials.h     Credenciais locais (gitignored)
    M360Credentials.h.example  Template de credenciais
```

> A infraestrutura do gateway (LEDs, webserver, WiFi, MQTT) vive em `lib/M360-DRY/`.
> O antigo diretório `gateway/ngm/` e o subdiretório `withLibDRY/` não existem mais.

---

## Convenções de Código

- **Linguagem dos comentários e logs Serial:** português
- **IDs reservados:** 254 = Intervalo (`V_VAR1`), 255 = Bateria (`V_VOLTAGE`), 253 = Debug remoto (`V_TEXT`, apenas lib M360-DRY — ver `M360Node::sendDebug()` / `CMD_DEBUG_NET`)
- **EEPROM nós (AVR):** endereços 512–515 via `M360::saveInterval()` — nunca `EEPROM.put()` direto
- **EEPROM gateway (ESP):** região 0–511 = MySensors (reservado), 512–520 = M360NodeConfig, 521+ = `DeviceConfig`/`M360DeviceConfig` com CRC
- **Perfil de energia:** exatamente um `M360::M360_*` no construtor do `M360Node`; na M360-LP, exatamente um de `LP_POWER_FIXED_5V` / `LP_POWER_BATTERY` no `nodeConfig.h`
- **Precisão float:** 1 casa decimal (`set(val, 1)`)
- **Solo (Nós 1 e 2):** `V_LEVEL` (37) em **ADC bruto 0–1023, valor alto = seco** (sonda resistiva); o Motor de Regras do Node-RED opera nessa escala (`inventario.md` §9)
- **JSON gateway:** `DynamicJsonDocument(512)` para mensagens, `(384)` para heartbeat, `(256)` para eventos
- **Macros MY_\*:** definidas exclusivamente no `platformio.ini` — nunca no `.cpp` após `#include <MySensors.h>`
- **Pinos virtuais MUX (Nó 99):** `pin = MUX_CHANNEL_OFFSET + canal` (100–115) — `setupPins()` deve ser omitido; pinos gerenciados em `initSensors()`

---

## Diretrizes de Comunicação e Formatação no Chat

- **Proibido usar blocos matemáticos/LaTeX (`$$...$$` ou `$...$`) para formatar texto comum ou destaques:**  
  Nunca utilize notação matemática LaTeX (`$$\text{...}$$`, `\textbf{...}`, etc.) para enfatizar frases, rótulos de botões, badges ou valores de telemetria no chat (ex.: proibido `$$\text{Logo ao lado de }\textbf{Nó físico ID: 4}\text{ está o badge verde: }...$$`).  
  Utilize sempre **Markdown nativo e limpo** (`**negrito**`, `*itálico*`, `` `código/badge inline` `` ou listas), mantendo a renderização fluida, elegante e perfeitamente legível na interface.

---

## Armadilhas Críticas da Integração MySensors ↔ MQTT ↔ Node-RED

> Estas regras custaram sessões de debugging. Leia antes de tocar em qualquer
> código de gateway ou Node-RED.

### ACK de transporte MySensors no gateway

`send(outMsg, true)` solicitaria eco do destino. O eco **é consumido internamente**
pela camada MySensors — **`receive()` nunca é chamado** para esse retorno. Por isso
o ACK precisa ser publicado à mão, com `publishTransportAck()`.

O gateway usa **`send(outMsg, false)`** deliberadamente, para não bloquear o loop
nem colidir pacotes. Todo o envio passa por `dispatchCommand()`, ponto único:

```cpp
const bool success = send(outMsg, false);
if (success) publishTransportAck(outMsg, targetNodeId);
else         publishTransportEvent("command_send_failed", details, targetNodeId);
```

> **O que esse `success` significa de fato:** apenas o auto-ACK de hardware do
> RF24 do **próximo salto** — não confirmação de que o nó recebeu ou aplicou o
> comando. Com o Nó 99 em modo repetidor na rede, o ACK pode vir do repetidor.
> A confirmação real é o **eco de aplicação do nó** (`M360Node.cpp`, `handleMessage()`
> reenvia o estado do item pelo `MyMessage` interno da lib depois de acionar o atuador).

### `outMsg.getSender()` retorna 0 no contexto de envio

Em mensagens **enviadas** pelo gateway, `getSender()` retorna `0` (ID do gateway),
não o nó de destino. O JSON de ACK deve usar `targetNodeId` explicitamente —
passar no 3º parâmetro de `Translator::toJSON(msg, isAck, nodeIdOverride)`.
`publishTransportAck()` em `libDryGatewayMqtt.cpp` já faz isso.

O mesmo vale para o tópico no modo nativo: `Translator::buildNativeTopic()` usa
`getSender()` e **não serve** para ACK — o tópico é montado com `targetNodeId`.

### Payload de `V_STATUS`: só `"0"` e `"1"` — tudo mais **desliga**

O nó lê o valor com `MyMessage::getBool()`, que para payload `P_STRING` faz
**`atoi()`**. `"true"`, `"ON"` ou qualquer lixo viram `0` — ou seja, **desligam** o
relé em vez de ligar, indistinguíveis de um OFF legítimo em qualquer log.

No modo nativo (`M360_NATIVE_MQTT=1`), `nodeId`/`sensorId`/`command`/`ack`/`type`
vão no **tópico** e o payload MQTT é só o valor bruto:

```
tópico:  m360/DF/0000/in/99/31/1/0/2
payload: 1
```

Publicar o envelope JSON como payload faz o gateway repassá-lo inteiro como
string ao nó, `atoi()` devolve 0 e **o relé nunca liga** — com ACK confirmado e
notificação de sucesso no caminho todo. Foi exatamente esse o defeito da aba
Irrigação do Node-RED. `Translator::validate()` hoje rejeita isso no gateway, mas
o `mqtt out` do Node-RED serializa objeto para JSON em silêncio: **conferir que
`msg.payload` é string** ao criar qualquer comando de atuação.

### `MAX_RT` no gateway acusa o **transmissor**, não o receptor

Diagnosticado em 20/08/2026, depois de uma caçada longa. Comandos do Node-RED
não chegavam ao Nó 99 — 0 de 20 numa captura — com o gateway acusando
`RF24:TXM:MAX_RT` e `st=NACK` em todo envio, enquanto o sentido nó→gateway
funcionava 100%. **A causa era o módulo nRF24 do gateway.** Trocá-lo resolveu.

A armadilha é uma correlação real que aponta para o lado errado: comandos
disparados logo depois de uma transmissão do nó entravam (`TSF:MSG:READ` 93 ms
depois), e em repouso não entravam. Isso parece "o nó só escuta após
transmitir", mas um transmissor marginal no gateway produz o mesmo padrão —
ele só acerta quando o rádio acabou de ser reconfigurado por uma recepção.

**O sinal que separa os dois lados:** se o nó registra `TSF:MSG:READ,0-0-255`
(broadcast) em repouso, o rádio dele **está** escutando — broadcast não usa
auto-ACK — e o defeito está no transmissor do gateway.

Antes de suspeitar de firmware, elimine o rádio. Estes foram descartados com
teste, não por dedução, e nenhum era a causa: exaustão de RAM; a lib M360-DRY e
o firmware da aplicação (um sketch MySensors puro, 419 bytes de RAM, ficou
igualmente surdo); o datarate; o módulo do nó; e alimentar o rádio do nó por
fonte independente.

**Ferramenta de diagnóstico:** `env:nano99_0001_diag` compila o Nó 99 com
`-D NODE99_HEALTH_LOG` — tick de 5 s com uptime e RAM livre, e sonda de TX a
cada 30 s. A instrumentação vive atrás do `#ifdef`, então `nano99_0001`
compila idêntico. Para testar a descida **sem acionar relé**, publique vazio em
`m360/{UF}/{CAR}/in/99/11/2/0/0` (C_REQ, somente leitura) e observe
`.../out/events`.

### Canal de rádio: o padrão (76) é o validado

Durante a caçada acima, o canal foi trocado para 86 na tentativa de fugir de
interferência. **Não era interferência.** Com o rádio do gateway trocado, o
canal padrão do MySensors (76) entrega 38/38 — medido em 20/08/2026, com o
único NACK ocorrendo 2,1 s antes de o nó concluir o boot, o que é corrida de
inicialização e não falha de enlace.

Não defina `MY_RF24_CHANNEL` sem uma medição que justifique. A configuração
validada é a do `[common]`: canal padrão, `RF24_250KBPS`, `RF24_PA_HIGH`.

### `V_LEVEL` (37) nos Nós 01 e 02 significa umidade de solo

Esses nós usam `V_LEVEL` para solo por decisão histórica, em ADC bruto 0–1023
(alto = seco). No Node-RED não há remapeamento: os filtros de solo
(`Filtro Umidade Solo Canteiro A/B`, `Coletor Telemetria Canteiro B & Clima`)
aceitam `type` 37 **ou** 3 (`V_PERCENTAGE`). Não mudar o tipo sem atualizar
simultaneamente o firmware e esses filtros.

### Fonte de clima do Node-RED: Nó 4, não o Nó 99

Desde 2026-10-17 (em produção), temperatura e umidade usadas pela automação vêm dos
children **11 (`V_TEMP`) e 12 (`V_HUM`) do Nó 4** (SolarMini). O Nó 99 na M360-ACT não tem
DHT11; o 11/12 do Nó 99 só existe no Nano e só alimenta o gráfico "Clima (Nó 99)".

| Consumidor (aba) | O que faz com o clima |
|---|---|
| `Coletor Telemetria Canteiro B & Clima` (Irrigação) | Grava `clima_dht11` no contexto, lido pelo `Motor de Regras Canteiro B` (travas de temperatura, risco fúngico, demanda atmosférica) |
| `Radar M360: Contexto 24h` (IA Repórter) | Média/mín/máx das 24 h pelos tópicos `/{CAR}/out/4/11/` e `/{CAR}/out/4/12/` da propriedade principal |
| `Tratar Comandos e Convites Telegram` (Telegram) | `/status` lê `mys_nodes["0001:4"].values["11"/"12"]` (chave `"<CAR>:<nodeId>"`) |

Tudo isso vale só para a propriedade principal (`global.m360_gw_principal`, hoje `0001`, a estufa em nRF24):
o `Coletor` descarta o Nó 4 de outros gateways. Multi-gateway: `inventario.md` §8.0.

Consequências: o clima é o **de fora da estufa**, e só muda a cada intervalo do Nó 4
(`LOW_POWER`, 30 min de fábrica) — o motor usa a última leitura. Sem nenhuma leitura no
contexto, o motor cai no fallback de 20 °C / 20 %. Mudar child, `V_*` ou o `nodeId` da fonte
exige editar as três funções acima na mesma entrega (contrato em `inventario.md` §6 e §8).

### Sincronizador ACK — critério de matching

Para comandos broadcast (`sensorId=255`), o ACK pode voltar com qualquer sensorId
do mesmo nó. Condição correta:

A confirmação é o **eco de aplicação do nó**, não o ACK de transporte:

```javascript
// só a fila do gateway de chegada (getSt(data.gwCar)) é consultada
data.nodeId == ci.targetNode &&
(ci.targetSensor == 255 || data.sensorId == ci.targetSensor) &&
data.command === 1 && data.type === 2 && data.ack === 0 &&
String(data.payload) === String(ci.payload)
```

Cada termo carrega um caso real:

| Termo | Por quê |
|---|---|
| fila do `data.gwCar` | Os `nodeId` se repetem entre gateways (cada um é uma propriedade). Sem isso, o eco do Nó 99 do `0001` confirmava comando pendente para o Nó 99 do `0000`. Todo comando precisa de `gwCar` — sem ele o Sincronizador **rejeita** (`inventario.md` §8.0) |
| `data.type === 2` | `C_SET` vale 1 e leituras de sensor também chegam como `command === 1`. Sem filtrar por `V_STATUS`, o relatório de clima do Nó 99 no Nano — que sai a cada minuto — confirmaria qualquer comando pendente para o nó |
| `data.ack === 0` | Descarta o ACK de transporte que o gateway fabrica em `publishTransportAck()`. Ele só prova que o **próximo salto** respondeu — com o Nó 99 em modo repetidor, pode vir do repetidor. Aceitá-lo dava "confirmado" com o nó desligado, e os 3 retries nunca disparavam na falha de última milha |
| `payload` igual | Evita casar com um eco de outra origem para o mesmo child — p.ex. o failsafe do Nó 99, que envia `0` sozinho ao estourar o tempo máximo ligado |

O `Decodificador Nativo` rotula `ack === 1` como **`direction: 'transport_ack'`**
(não `'ack'`), justamente para que essa distinção não dependa de convenção tácita.
`Mapeia nós` também ignora `ack == 1` ao gravar `values[]`, senão o dashboard
mostraria estado de relé que nenhum nó confirmou.

> Consequência esperada: comando para um child que **não é atuador** (o nó só
> ecoa `kind == M360_ACTUATOR`) agora falha com erro após 3 tentativas, em vez de
> ser falsamente confirmado. É o diagnóstico correto.
