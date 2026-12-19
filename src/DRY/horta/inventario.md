# Inventário de Nós e Child IDs — M360 Horta

Relação de todos os nós da rede MySensors e de seus child IDs, um a um.

> **Fonte:** extraído dos arrays `NODE_ITEMS[]` / `nodeItems[]` de cada nó, dos
> `#define CHILD_ID_*` dos respectivos `sensorDrivers.h` e dos `#define MY_NODE_ID`
> em `src/DRY/horta/platformio.ini`. Ao alterar qualquer child ID no firmware,
> atualizar esta tabela **e** o `flows.json` — ver
> [Contrato com o Node-RED](#8-contrato-com-o-node-red).
>
> **Regra do projeto:** qualquer alteração de código em `src/DRY/horta/` deve ser
> refletida neste arquivo na **mesma** entrega — ver `CLAUDE.md`, `AGENTS.md`,
> §4.1 do SKILL `bmad-mysensors-node-coding` e R12 do workflow `m360-node-factory`.

---

## 1. Visão geral da rede

O sub-projeto **Horta** opera com **três gateways independentes** (`UF/CAR`), cada um com sua própria rede de rádio.

> **O rádio é decidido por CAR (propriedade), desde 2026-12-17.** Ao implantar um CAR
> novo, **perguntar** se a rede será **nRF24** ou **LoRa**, e registrar a resposta nas
> tabelas abaixo antes de gravar qualquer placa. Todos os nós e o gateway de um CAR usam
> o mesmo rádio. Convenção de nome: todo env LoRa (`${lora_net.flags}` ou o bloco de canal próprio do CAR) termina em **`_lora`**;
> os envs sem sufixo são nRF24. O firmware anexa o rádio à versão apresentada
> (`I_SKETCH_VERSION`): `2.0.0-nrf24` ou `2.0.0-lora` (`M360_RADIO_TAG`, M-DRY 2.3.0). Ela
> aparece no boot serial e na descrição do nó no Node-RED: conferir ali em que rede a placa
> foi gravada.

> **Uma pasta por CAR no firmware, desde 2026-12-18:** `src/DRY/horta/cars/<UF>-<CAR>/`
> tem o `platformio.ini` com os envs da propriedade e a **cópia própria** do `nodeConfig.h`
> de cada nó (`no<NN>/`: children, rótulos, failsafe). Mudar a cópia de um CAR não afeta os
> outros. Nome do env: `<placa><nó>_<CAR>[_variante]` (`act99_0001`, `nano99_0001_rep`,
> `act99_0002_lora`). Hoje as cópias de `DF-0001` e `DF-0002` são iguais para o Nó 1; o Nó 99 da `DF-0002` tem a sua (§7.6) e as da `DF-0003` são próprias (§4.1 e §7.5).
>
> **Tabela gerada por propriedade:** `cars/<UF>-<CAR>/inventario-gerado.md` lista os children
> de cada env **lidos do binário compilado** (`NODE_ITEMS[]` no `firmware.elf`), gerado por
> `python src/DRY/horta/tools/inventario_car.py`. Este arquivo continua sendo o contrato com o
> Node-RED e guarda os porquês; o gerado é o que de fato está em cada firmware. O
> `--check` falha se um gerado estiver defasado ou se um rótulo do binário não aparecer aqui.

### 1.1 Gateways e topologia por rede

| Gateway (`UF/CAR`) | Prefixo MQTT | Rádio | Env do Gateway (Nó 0) | Nós na rede | Finalidade |
|---|---|---|---|---|---|
| **`DF/0001`** | `m360/DF/0001` | **nRF24L01+** (2,4 GHz, ch 76, 250 kbps) | `d1gw_0001` (protótipo) · `gw_0001` (M360-GW) | **1, 2, 4, 99** | Rede da estufa em campo |
| **`DF/0002`** | `m360/DF/0002` | **RFM95W / LoRa** (916,8 MHz, BW125/CR45/SF7) | `d1gw_0002_lora` (protótipo) · `gw_0002_lora` (M360-GW) | **1, 99** | Segunda rede (LoRa — Nós **01** e **99**; o 99 com uma solenoide, bomba de irrigação e vazão, §7.6) |
| **`DF/0003`** | `m360/DF/0003` | **RFM95W / LoRa** (**918,4 MHz**, canal k = 16 da grade D-09, BW125/CR45/SF7) | `gw_0003_lora` (M360-GW) | **1, 99** | "Horta Daí": 4 setores de gotejamento (desde 2026-12-18; placas ainda não gravadas) |

> **O CAR não vem do env:** fica na `M360DeviceConfig` (EEPROM) e é gravado pelo
> portal web do gateway (`/save`). `M360_CAR_NUMBER` de `M360Credentials.h` (`0000`)
> só vale com a EEPROM vazia ou depois de um factory reset. **`0000` não é usado por
> nenhuma rede** (desde 2026-11-26): gateway publicando em `m360/DF/0000` é placa
> gravada sem passar pelo portal. Foi assim que a bancada LoRa apareceu como `0000`
> e o inventário ficou com os CARs trocados em relação ao campo.

### 1.2 Relação de nós por rede

| Gateway | Nó | Env PlatformIO | Placa | Perfil | Children | Consumido pelo Node-RED |
|---|---:|---|---|---|---|---|
| **`0001`** | **0** | `d1gw_0001` (protótipo) · `gw_0001` (M360-GW) | ESP8266 D1 Mini · D1 Mini no carrier M360-GW | — | — | Gateway MQTT `m360/DF/0001` (não tem children) |
| **`0001`** | **1** | `lp01_0001` (M360-LP) · `nano01_0001` · `promini01_0001` (legado) | Pro Mini 3,3 V/8 MHz · Nano 5V · Pro Mini 16MHz | `LOW_POWER` na M360-LP (bateria) · `ALWAYS_ON` nos legados | 1–6 | Sim — Filtro Umidade Solo Canteiro A |
| **`0001`** | **2** | `lp02_0001` (M360-LP) · `nano02_0001` (legado) | Pro Mini 3,3 V/8 MHz · Nano 5V | `ALWAYS_ON` | 1–6 | Sim — Filtro Canteiro B + Motor de Regras |
| **`0001`** | **4** | `promini04_0001` | Pro Mini 16MHz | `LOW_POWER` | 1, 11, 12 | Sim — Filtro Clima SolarMini; **fonte de clima** do Motor de Regras, do Radar M360 e do `/status` do Telegram (11, 12) |
| **`0001`** | **99** | `act99_0001` (M360-ACT) · `act99_0001_rep` · `nano99_0001` · `nano99_0001_rep` (legado) | Pro Mini 3,3 V/8 MHz · Nano 5V | `ALWAYS_ON` (`REPEATER` nos `_rep`) | ACT: 21, 31–39 · Nano: 11, 12, 21, 31–39 | Sim — comandos e vazão; clima (11, 12) só com o Nano e só para o gráfico "Clima (Nó 99)" — a fonte de clima é o Nó 4 |
| **`0002`** | **0** | `d1gw_0002_lora` (protótipo) · `gw_0002_lora` (M360-GW) | ESP8266 D1 Mini · D1 Mini no carrier M360-GW | — | — | Gateway MQTT `m360/DF/0002` (não tem children) |
| **`0002`** | **1** | `lp01_0002_lora` (M360-LP) | Pro Mini 16 MHz com clock ÷ 2 (`LP_CLOCK_DIV2`), roda a 8 MHz | `LOW_POWER` (bateria + painel solar, intervalo 30 min) | 1–6 | Sim — Filtro Umidade Solo Canteiro A |
| **`0002`** | **99** | `act99_0002_lora` (M360-ACT com mezanino RFM95W, COM15) | Pro Mini 16 MHz (`pro16MHzatmega328`), 5 V na entrada | `ALWAYS_ON` | 21, 31, 38 | Painel manual (31 e 38), vazão (21) e backstop do Reconciliador (31, 38); perfil `solo-gotejamento` (§7.6) |
| **`0003`** | **0** | `gw_0003_lora` (M360-GW) | D1 Mini no carrier M360-GW + RFM95W | — | — | Gateway MQTT `m360/DF/0003` (não tem children) |
| **`0003`** | **1** | `lp01_0003_lora` (M360-LP) | Pro Mini 3,3 V/8 MHz | `LOW_POWER` (bateria + painel solar, intervalo 30 min) | 1–7, 9, 11, 12 | Telemetria e mapa; nenhuma automação ainda (§4.1) |
| **`0003`** | **99** | `act99_0003_lora` (M360-ACT com mezanino RFM95W) | Pro Mini 3,3 V/8 MHz | `ALWAYS_ON` | 21, 31–34 | Painel manual (só 31–33 têm botão), backstop do Reconciliador (31–34); perfil `solo-gotejamento` (§7.5) |

**Total por gateway:**
- **Gateway `0001`:** 27 children declarados (6 + 6 + 3 + 12) com o Nó 99 no Nano, ou 25 na M360-ACT (sem os children 11 e 12); mais os 3 reservados (253, 254, 255) por nó.
- **Gateway `0002`:** 9 children declarados (6 no Nó 1 + 3 no Nó 99: child 21, 31 e 38); mais os 3 reservados (253, 254, 255) por nó.
- **Gateway `0003`:** 15 children declarados (10 no Nó 1 + 5 no Nó 99: child 21 e 31–34); mais os 3 reservados (253, 254, 255) por nó.

*Nota de Hardware:* Os children, rótulos (`label`), tipos `S_*`/`V_*` e payloads do Nó **1** (§4) são idênticos nos gateways `0001` e `0002`; o Nó **99** da `0002` tem os seus (§7.6), e a `0003` também (§4.1 e §7.5). Todos os módulos nRF24L01+ possuem capacitor de desacoplamento instalado (premissa de hardware confirmada). O rádio é escolhido por rede: a rede **`0001`** (estufa) usa **nRF24L01+** (`[common] radio_flags` e `[proto_rf24]`), o Kit Hélio usa `[kit_helio]` (Apêndice A), a rede **`0002`** usa **RFM95W / LoRa 916,8 MHz** (`${lora_net.flags}`: `d1gw_0002_lora`, `gw_0002_lora`, `lp01_0002_lora` e `act99_0002_lora`), e a rede **`0003`** usa **RFM95W / LoRa 918,4 MHz** (`${lora_0003.flags}`, em `cars/DF-0003/platformio.ini`: `gw_0003_lora`, `lp01_0003_lora` e `act99_0003_lora`). Frequências diferentes porque os IDs de nó (1 e 99) se repetem: na mesma frequência, um gateway leria os nós do outro. O canal por propriedade em tempo de execução (grade D-09 pelo portal) ainda não existe; por ora a frequência sai do env.

---

## 2. Como ler os atributos

Cada item é um `M360::M360ItemDef` ([`lib/M360-DRY/src/M360Node.h`](../../../lib/M360-DRY/src/M360Node.h)),
com os campos abaixo na ordem em que aparecem no código:

| Campo | Significado |
|---|---|
| `childId` | Identificador do sensor na rede MySensors (1–252) |
| `kind` | `M360_SENSOR` (só lê) ou `M360_ACTUATOR` (lê e escreve) |
| `presentationType` | Tipo `S_*` anunciado no `present()` — define o ícone/classe no controlador |
| `valueType` | Tipo `V_*` do payload — define como o valor é interpretado |
| `pin` | Pino físico, pino virtual MUX (`100 + canal`) ou `-1` se resolvido em software |
| `reportIntervalMin` | **Não implementado** — a lib não lê o campo. O envio sai quando o valor muda mais de 0,05 ou após 10 ciclos sem mudança |
| `readSamples` | **Não implementado** — a lib chama o callback de leitura uma única vez por ciclo |
| `label` | Nome enviado no `present()`; é o que o Node-RED exibe e usa em `child.de` |
| `wakeOnRadio` | `true` = solicita o estado ao gateway após acordar |
| `flags` | bit 0 = multiplica o valor por 100 e envia como inteiro |

### Tipo do payload por `valueType`

Determinado por como `M360Node` serializa ([`M360Node.cpp`](../../../lib/M360-DRY/src/M360Node.cpp)):

| `valueType` | Nº | Tipo do payload | Como é enviado |
|---|---:|---|---|
| `V_TEMP`, `V_HUM`, `V_LEVEL`, `V_FLOW` | 0, 1, 37, 34 | **float**, 1 casa decimal | `set(valor, 1)` |
| `V_STATUS` | 2 | **bool** (`0` / `1`) | `set(estado)` |
| `V_VOLTAGE` | 38 | **float**, 1 casa decimal | `set(tensao, 1)` |
| `V_VAR1` | 24 | **uint16** (minutos) | `set(intervalo)` |
| `V_TEXT` | 47 | **string** (máx. 24 chars) | `set(texto)` |
| qualquer, com `flags` bit 0 | — | **int32** (valor × 100) | `set((int32_t)(v * 100))` |

> Nenhum item declarado hoje usa `flags` bit 0 — **todos** os sensores enviam
> float com 1 casa decimal.

---

## 3. Child IDs reservados pela biblioteca

Presentes em **todos** os nós que usam `M360::M360Node`, criados automaticamente
por `begin()`. Nunca declarar em `NODE_ITEMS[]`.

| Child | `valueType` | Payload | Direção | Uso |
|---:|---|---|---|---|
| **253** | `V_TEXT` (47) | string ≤ 24 chars | nó → gateway | Debug remoto (`M360Node::sendDebug()`); responde a `DEBUG_NET` com `P:<parent> D:<dist> R:<S/N>` |
| **254** | `V_VAR1` (24) | uint16 (minutos) | bidirecional | Intervalo de reporte; aceita `C_SET` e confirma reenviando o valor vigente |
| **255** | `V_VOLTAGE` (38) | float, 1 casa | nó → gateway | Tensão da bateria |

> O nó **não** declara buffer para eles: desde a M360-DRY 2.0.0 a lib monta a
> mensagem de cada envio — destes três e dos itens de `NODE_ITEMS[]` — num único
> `MyMessage` interno. Os rótulos (`label`) ficam na Flash (`PROGMEM` +
> `M360_LABEL()`); o texto enviado no `present()` é o mesmo de antes.

### Faixas normativas

Definidas em [`lib/M360-DRY/src/M360Constants.h`](../../../lib/M360-DRY/src/M360Constants.h).

| Faixa | Domínio | Constantes |
|---|---|---|
| 1 – 10 | Solo | `CHILD_ID_SOLO_MIN` / `_MAX` |
| 11 – 20 | Clima | `CHILD_ID_CLIMA_MIN` / `_MAX` |
| 21 – 30 | Hidrometria | `CHILD_ID_FLOW_MIN` / `_MAX` |
| 31 – 40 | Atuação | `CHILD_ID_ACTUATOR_MIN` / `_MAX` |

---

## 4. Nó 1 — `01nodeSolo3dNano` (Canteiro A)

**Env:** `lp01_0001` (placa M360-LP, `cars/DF-0001/no01/nodeConfig.h`) · `lp01_0002_lora` (M360-LP com Pro Mini de 16 MHz e clock dividido por 2, rede LoRa `0002`, `cars/DF-0002/no01/nodeConfig.h`; chamava-se `lp_01_lora` até 2026-12-18 e `lp_01_div2` até 2026-12-17 — gravado em 2026-11-26) · `nano01_0001` (Nano 5V) · `promini01_0001` (Pro Mini 16MHz) — legados
**Perfil:** na M360-LP, `M360_LOW_POWER` desde 2026-11-26 — bateria 3,7 V + painel solar (TP4056+DW01 em J_VIN), `smartSleep()` entre leituras, bateria no child 255 pelo A6, sem rádio abaixo de 3,0 V; 10 ciclos de 30 s após o boot e depois o intervalo da EEPROM (child 254) — **30 min** no `lp_01_div2` (`M360_DEFAULT_INTERVAL=30`; gravado também na EEPROM da placa em campo). Nos legados (Nano/Pro Mini 16MHz), `M360_ALWAYS_ON` — fonte fixa 5 V. O trilho dos sensores (VSW na LP, D3 no Nano) só liga durante a varredura
**Hardware:** M360-LP: 6 sondas resistivas pela porta J1 via 74HC4051 (ch0–ch5 em A0). Nano: 6 eletrodos direto em A0–A5

| Child | Label | `kind` | `S_*` | `V_*` | Payload | Pino | `reportIntervalMin` | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|---|:---:|:---:|:---:|
| **1** | `A_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch0 · Nano A0 | 0 | false | 0 |
| **2** | `A_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch1 · Nano A1 | 0 | false | 0 |
| **3** | `A_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch2 · Nano A2 | 0 | false | 0 |
| **4** | `A_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch3 · Nano A3 | 0 | false | 0 |
| **5** | `A_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch4 · Nano A4 | 0 | false | 0 |
| **6** | `A_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch5 · Nano A5 | 0 | false | 0 |

Convenção do label: `<canteiro>_<distância>_<profundidade>`.
Na M360-LP, aproximar um ímã do reed (SW1, D3) força a leitura e o envio de todos os children 1–6, mude o valor ou não (`lp/README.md`). Nenhum child novo.
Coluna **Pino**: na M360-LP o `pin` do item é o código `LP_SRC_SOIL(ch)` (100+ch, canal do 74HC4051, porta J1: ch0/ch1 estaca de 1 m, ch2/ch3 de 3 m, ch4/ch5 de 5 m); no Nano é a porta analógica nativa.
**Escala:** ADC bruto 0–1023 — valor alto = solo seco. Ver [§9](#9-escalas-e-unidades).

### 4.1 Nó 1 da `DF/0003` — solo dos 4 setores, ar e temperatura do solo

**Env:** `lp01_0003_lora` (placa M360-LP com Pro Mini 3,3 V/8 MHz, rede LoRa `0003`, `cars/DF-0003/no01/nodeConfig.h`; ainda não gravado)
**Perfil:** `M360_LOW_POWER` — bateria 3,7 V + painel solar, igual ao Nó 1 da LP em §4 (warm-up de 10 × 30 s, depois **30 min** de `M360_DEFAULT_INTERVAL`; bateria no child 255)
**Hardware:** 7 sondas resistivas via 74HC4051 (J1 ch0–ch5 e J2 ch6; ch7 livre), DHT11 em A2, DS18B20 em A1, todos no trilho VSW

| Child | Label | `kind` | `S_*` | `V_*` | Payload | Pino | `reportIntervalMin` | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|---|:---:|:---:|:---:|
| **1** | `Set1_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch6 (J2) | 0 | false | 0 |
| **2** | `Set2_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch0 | 0 | false | 0 |
| **3** | `Set2_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch1 | 0 | false | 0 |
| **4** | `Set3_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch2 | 0 | false | 0 |
| **5** | `Set3_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch3 | 0 | false | 0 |
| **6** | `Set4_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch4 | 0 | false | 0 |
| **7** | `Set4_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch5 | 0 | false | 0 |
| **9** | `T.Solo` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa (°C) | DS18B20 (A1) | 0 | false | 0 |
| **11** | `T.Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa (°C) | DHT11 (A2) | 0 | false | 0 |
| **12** | `UR.Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | float, 1 casa (%) | DHT11 (A2) | 0 | false | 0 |

Convenção do label: `Set<setor>_<profundidade>`. O setor é o canteiro regado pela solenoide de mesmo
número no Nó 99 (§7.5): o setor 1 tem só a sonda de 10 cm; os setores 2–4, um par 10 + 30 cm na mesma
estaca da J1. O child 8 fica reservado para uma sonda futura no ch7.
**Escala:** solo em ADC bruto 0–1023, valor alto = seco (§9).
**Node-RED:** os filtros de solo e a automação de rega são da propriedade principal (`0001`); aqui por ora
só há telemetria, mapa e gráficos. A automação desta propriedade (sondas + previsão do tempo) é a próxima
fatia do épico Node-RED por perfil.

---

## 5. Nó 2 — `02nodeSolo3dNano` (Canteiro B)

**Env:** `lp02_0001` (placa M360-LP, `cars/DF-0001/no02/nodeConfig.h`) · `nano02_0001` (Nano 5V, legado)
**Perfil:** `M360_ALWAYS_ON` — fonte fixa 5 V
**Hardware:** idêntico ao nó 1, instalado no canteiro B. Alimenta o **Motor de Regras Canteiro B**.

| Child | Label | `kind` | `S_*` | `V_*` | Payload | Pino | `reportIntervalMin` | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|---|:---:|:---:|:---:|
| **1** | `B_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch0 · Nano A0 | 0 | false | 0 |
| **2** | `B_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch1 · Nano A1 | 0 | false | 0 |
| **3** | `B_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch2 · Nano A2 | 0 | false | 0 |
| **4** | `B_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch3 · Nano A3 | 0 | false | 0 |
| **5** | `B_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch4 · Nano A4 | 0 | false | 0 |
| **6** | `B_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | float, 1 casa | LP ch5 · Nano A5 | 0 | false | 0 |

---

## 6. Nó 4 — `04noodeSolarMini` (clima + solo, alimentação solar)

**Env:** `promini04_0001` (Pro Mini 5V/16MHz)
**Perfil:** `M360_LOW_POWER`
**Hardware:** DHT11 (ar) + DS18B20 (solo), 18650 direto no VCC carregada por painel solar (TP4056)

> **Fonte de clima do Node-RED** (desde 2026-10-17, em produção): os children 11 e 12 deste nó
> alimentam o Motor de Regras do Canteiro B (`clima_dht11`, gravado pelo `Coletor Telemetria
> Canteiro B & Clima`), o relatório diário `Radar M360` e o `/status` do Telegram — ver §8. O nó
> fica fora da estufa e transmite a cada intervalo (30 min de fábrica): o motor usa a última
> leitura recebida, desde que tenha no máximo 2 h (o mesmo vale para a previsão do Open-Meteo).
> Renumerar 11/12 ou mudar o `V_*` aqui quebra essas três consumidoras em silêncio; sem leitura,
> ou com leitura de mais de 2 h, o fallback do motor é 20 °C / 20 %.

**Intervalo de transmissão:**
- **Warm-up pós-boot:** 10 ciclos de 30 s (~5 min de relógio) — confirma a reconexão logo após o reset. Contado em ciclos, não em `millis()`, que para durante o `smartSleep()`.
- **Nominal:** o valor gravado na EEPROM (child 254). Padrão de fábrica 30 min (`-D M360_DEFAULT_INTERVAL=30` no env), válido só para EEPROM virgem — nós já gravados mantêm o valor atual até receber um novo intervalo pelo dashboard (ação `SET_INTERVAL`, que publica `C_SET V_VAR1` no child 254).
- Ao fim do warm-up (`setIntervalMs(0)`) o nó ecoa o intervalo vigente no child 254; o Node-RED guarda esse valor em `declaredIntervalMs` e o usa como cadência esperada, com precedência sobre a média móvel `cycleMs`.
- Um `C_SET V_VAR1` do Node-RED durante o warm-up cancela o override e persiste o intervalo desejado; o Sincronizador ACK aguarda o eco do child 254 (`type 24`) com o mesmo payload e reenvia até 3 vezes.

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Sensor | Pino | `reportIntervalMin` | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|---|---|---|:---:|:---:|:---:|
| **1** | `CHILD_ID_SOIL_TEMP` | `Temperatura Solo` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa | DS18B20 | −1 | 1 | false | 0 |
| **11** | `CHILD_ID_TEMP` | `Temperatura Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa | DHT11 | −1 | 1 | false | 0 |
| **12** | `CHILD_ID_HUM` | `Umidade Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | float, 1 casa | DHT11 | −1 | 1 | false | 0 |

`pin = -1` porque a leitura é resolvida por `childId` em `sensorDrivers.cpp`, não
por porta. O `reportIntervalMin = 1` declarado não tem efeito (campo não lido pela lib).

> A bateria (child 255) usa o padrão da lib: VCC medido contra o bandgap interno
> de 1,1 V. Só vale porque a 18650 alimenta o VCC direto, sem passar pelo RAW —
> ver `nos/04noodeSolarMini/esquema_eletrico.md` §3. O antigo divisor 100k/100k
> em A0 saiu: travava a leitura em ~3,3 V. O child 255 continua reportando float
> com 1 casa.

---

## 7. Nó 99 — `99nodeReles` (atuação central da estufa)

**Env:** `act99_0001` · `act99_0001_rep` (placa **M360-ACT**, Pro Mini 3,3 V / 8 MHz, `-D NODE99_BOARD_ACT`) · `act99_0002_lora` (mesma placa na rede LoRa `0002`, mezanino RFM95W, `${lora_net.flags}`) · `nano99_0001` · `nano99_0001_rep` (Nano 5 V, legado). Os `_rep` são o mesmo hardware com `MY_REPEATER_FEATURE`. É um fonte só: a flag muda a pinagem e remove o DHT.
**Itens:** `NODE_ITEMS[]`, rótulos e tempos do failsafe ficam na cópia de cada propriedade (via `-I`), desde 2026-12-18: `cars/DF-0001/no99/nodeConfig.h` (`act99_0001*`, `nano99_0001*`) e `cars/DF-0002/no99/nodeConfig.h` (`act99_0002_lora`). O `.cpp` é o mesmo para todas. A cópia do `DF-0001` tem o perfil **hidroponia**, descrito nas tabelas abaixo; a do `DF-0002` era igual até 2026-12-18 e hoje tem uma solenoide, a bomba de irrigação e a vazão (§7.6).
**Perfil:** `M360_ALWAYS_ON` — fonte fixa, timer por `millis()`, nunca dorme; `M360_REPEATER` nos envs `_rep`
**Repareamento (só M360-ACT):** ímã no reed (A4) por 3 s → nova busca do gateway, reapresentação dos children e reenvio da vazão (21) e da bateria, sem reboot; o estado dos relés 31–39 **não** é reenviado; publica `REJOIN` / `REJOIN:OK` no child 253 (debug). Nenhum child novo.
**Hardware:** MUX CD74HC4067 + 9 relés + sensor de vazão YF-S201; **DHT11 só no Nano** — a M360-ACT não tem o sensor (decisão de 2026-10-14)

### 7.1 Sensores

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Pino | `reportIntervalMin` | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|---|---|:---:|:---:|:---:|
| **11** | `CHILD_ID_DHT_TEMP` | `Temperatura do Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa | D2 — **só Nano** | 0 | false | 0 |
| **12** | `CHILD_ID_DHT_HUM` | `Umidade do Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | float, 1 casa | D2 — **só Nano** | 0 | false | 0 |
| **21** | `CHILD_ID_FLOW` | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | float, 1 casa | D3 (INT1) — Nano `INPUT_PULLUP`, ACT `INPUT` | 0 | false | 0 |

**Na M360-ACT (`act99_0001`) os children 11 e 12 não existem:** `NODE_ITEMS[]` é
compilado sem eles atrás de `#ifndef NODE99_BOARD_ACT`, e a placa não tem DHT.
O nó apresenta 10 children (21 e 31–39). Na ACT o D3 fica em `INPUT` puro
porque a placa condiciona o sinal (R3 10 kΩ em série, R4 100 kΩ para GND,
clamp BAT54WS) — o pull-up interno contra o R3 deixaria o nível baixo acima
do VIL.

O child 21 declara `pin = -1`: a leitura é despachada por `childId` para
`readFlowLpm()`, que consome o contador de pulsos da ISR ligada a D3/INT1.

### 7.2 Atuadores

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Campo `pin` | Pino/canal | `reportIntervalMin` | `wakeOnRadio` | `flags` | Carga |
|---:|---|---|---|---|---|---|---|---|:---:|:---:|:---:|---|
| **31** | `CHILD_ID_SOL_A` | `Sol.CanteiroA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 0` = 100 | MUX C0 | 0 | false | 0 | Solenóide gotejamento Canteiro A, 12V |
| **32** | `CHILD_ID_SOL_B` | `Sol.CanteiroB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 1` = 101 | MUX C1 | 0 | false | 0 | Solenóide gotejamento Canteiro B, 12V |
| **33** | `CHILD_ID_SOL_C` | `Sol.CanteiroC` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 2` = 102 | MUX C2 | 0 | false | 0 | Solenóide gotejamento Canteiro C, 12V |
| **34** | `CHILD_ID_PERIST_A` | `Perist.SuplA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 3` = 103 | MUX C3 | 0 | false | 0 | Peristáltica suplemento A, 12V/0,5A |
| **35** | `CHILD_ID_PERIST_B` | `Perist.SuplB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 4` = 104 | MUX C4 | 0 | false | 0 | Peristáltica suplemento B, 12V/0,5A |
| **36** | `CHILD_ID_PH_PLUS` | `Perist.pH+` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 5` = 105 | MUX C5 | 0 | false | 0 | Peristáltica pH+, 12V/0,5A |
| **37** | `CHILD_ID_PH_MINUS` | `Perist.pH-` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 6` = 106 | MUX C6 | 0 | false | 0 | Peristáltica pH−, 12V/0,5A |
| **38** | `CHILD_ID_NFT_PUMP` | `BombaNFT` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `PIN_NFT_PUMP` = A0 | Nativo A0 | 0 | false | 0 | Bomba circulação NFT, 220V AC |
| **39** | `CHILD_ID_NFT_OXI` | `BombaOxi` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `PIN_NFT_OXI` = A1 | Nativo A1 | 0 | false | 0 | Bomba oxigenação NFT, 220V AC |

**Concorrência:** apenas **um** canal MUX (31–37) pode estar ligado por vez — o
driver desliga o anterior antes de comutar. Os nativos (38, 39) são livres.

Ao comutar, o nó **ecoa `V_STATUS=0` do child preemptado** antes do eco do child
comandado (`writeNodeItem()` devolve o canal desligado; ver
`reportPreemptedMuxChannel()`). O Node-RED recebe, nessa ordem, `31→0` e `32→1`.
Sem esse eco, ligar a Solenóide B durante a rega da A cortaria a irrigação da A
sem nenhum sinal — o dashboard continuaria mostrando as duas ligadas.

**Lógica dos relés:** Active-LOW (`LOW` = ligado), com ligação em NA/COM para que
uma falha ou reset deixe as cargas desligadas.

**Pinagem completa (Nano):** MUX `SIG=D8`, `S0–S3=D4–D7` · DHT11 `D2` · Vazão `D3` ·
Bombas `A0`/`A1` · NRF24 `D9–D13`.

**Pinagem completa (M360-ACT, netlist de 2026-10-14):** MUX `SIG=D8`, `S0–S3=D4–D7`
e Bombas `A0`/`A1`, todos via 74HCT244 (fronteira 3,3 → 5 V) · `/OE` do 74HCT244 em
`A5`, liberado por **último** em `initSensors()` — enquanto está alto nenhum relé
aciona · Vazão `D3` em `INPUT` · RFM95W `D2`=DIO0, `A2`=DIO1, `A3`=RESET
(`MY_RFM95_RST_PIN=17`), `D10–D13` SPI; nRF24 legado no header J6 com CE=`D2`
(`MY_RF24_CE_PIN=2`) e CSN=`D10` · reed `A4` · analógica da porta J5 em `A6`
(sem child) · `D9` livre. Child IDs e rótulos dos atuadores são os mesmos do Nano.

### 7.3 Failsafe de atuação

Cada atuador tem um **tempo máximo ligado**. Ao estourar, o nó desliga a carga
sozinho e envia `V_STATUS=0` ao gateway — o Node-RED recebe isso como uma
leitura normal (`command=1`, `type=2`, `ack=0`) e reconcilia o estado.

| Child | Carga | Tempo máximo | Motivo |
|---:|---|---:|---|
| 31, 32, 33 | Solenóides de gotejamento | **600 s** | A irrigação real usa no máximo 300 s (cron do Canteiro A) |
| 34, 35, 36, 37 | Peristálticas (suplemento, pH) | **120 s** | Dosagem é sempre curta |
| 38, 39 | Bombas NFT (circulação, oxigenação) | **sem limite** | Regime contínuo por projeto — um timeout interromperia a hidroponia |

Mecanismo em `99nodeReles.cpp` (`armFailsafe()`, `checkActuatorFailsafe()`),
avaliado a cada volta do `loop()`; a tabela de prazos (`maxOnSecondsFor()`) é do
perfil, em `cars/DF-0001/no99/nodeConfig.h`.

**Por que existe:** nenhuma camada acima do nó garante o comando OFF. O
desligamento da irrigação é agendado por `setTimeout()` dentro de um function
node do Node-RED, que morre em qualquer redeploy ou restart; e o gateway publica
o ACK assim que o rádio confirma o salto (`send(outMsg, false)` +
`publishTransportAck()`), então o Sincronizador dá o comando por confirmado e
nunca reenvia. Este failsafe é a única proteção que sobrevive à queda do WiFi,
do MQTT, do Node-RED e do próprio gateway.

> Ao alterar um tempo aqui, conferir se o fluxo do Node-RED não pede uma janela
> maior — uma rega mais longa que o limite seria cortada pela metade, e o único
> sinal seria o `V_STATUS=0` inesperado.

O prazo conta do **primeiro ON**: um ON repetido para um child que já está ligado
ecoa o estado, mas **não rearma** o prazo (desde 2026-10-17). Retries do
Sincronizador ou regas encadeadas não estendem o tempo ligado; para regar de novo
depois do corte, é preciso OFF e ON. Um OFF seguido de ON começa um prazo novo.

Ao ligar um canal MUX, o failsafe desarma o prazo dos demais canais MUX — o
hardware já os desligou, e disparar o failsafe sobre um relé desligado geraria
log e tráfego de rádio inúteis. O eco de `V_STATUS=0` do child preemptado é
responsabilidade do `writeItem()` (ver §7.2).

### 7.4 Perfil solo-gotejamento (modelo, desde 2026-12-18)

Perfil padrão para propriedades **sem hidroponia** (cerca de 90% das previstas). **Nenhuma
propriedade o usa ainda:** é um modelo em `cars/_modelos/solo-gotejamento/no99/nodeConfig.h`,
compilado pelo env `act99_modelo_solo` só para provar que compila. Para implantar, copiar a pasta
para `cars/<UF>-<CAR>/no99/` e criar o env da propriedade (ver `cars/_modelos/platformio.ini`).

Mesma placa (M360-ACT) e **mesma fiação de quadro** do perfil hidroponia: as solenoides nos
canais 0–2 do MUX e a bomba na porta do A0. Sem peristálticas (34–37), sem oxigenação (39) e
sem DHT (11/12, a ACT não tem pino para ele). O nó apresenta **5 children**: 21, 31, 32, 33 e 38.

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Campo `pin` | Pino/canal | Failsafe | Carga |
|---:|---|---|---|---|---|---|---|---|---:|---|
| **21** | `CHILD_ID_FLOW` | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | float, 1 casa | -1 | D3 (INT1) | — | YF-S201 |
| **31** | `CHILD_ID_SOL_A` | `Sol.Setor1` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 0` = 100 | MUX C0 | 600 s | Solenoide de gotejamento, setor 1 |
| **32** | `CHILD_ID_SOL_B` | `Sol.Setor2` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 1` = 101 | MUX C1 | 600 s | Solenoide de gotejamento, setor 2 |
| **33** | `CHILD_ID_SOL_C` | `Sol.Setor3` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `MUX_CHANNEL_OFFSET + 2` = 102 | MUX C2 | 600 s | Solenoide de gotejamento, setor 3 |
| **38** | `CHILD_ID_BOMBA_IRRIG` (= `CHILD_ID_NFT_PUMP`) | `BombaIrrig` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `PIN_NFT_PUMP` = A0 | Nativo A0 | **1200 s** | Bomba de irrigação |

`reportIntervalMin` 0, `wakeOnRadio` false e `flags` 0 em todos. As solenoides seguem a regra
de **um canal MUX por vez** (§7.2): ligar um setor desliga o anterior. A bomba é independente
do MUX e tem prazo maior porque fica ligada enquanto os setores são regados em sequência
(3 × 300 s = 900 s); uma propriedade que regue mais tempo seguido precisa aumentar o prazo na
sua cópia do `nodeConfig.h`.

> **Node-RED só conhece este perfil em parte** (épico Node-RED por perfil, em andamento). Já
> fazem: o `Mapeia nós` detecta o perfil pelos children apresentados (§8.0), e o `Reconciliador
> de Irrigacao` vigia a bomba 38 deste perfil com backstop de 21 min, acima dos 1200 s do
> failsafe (na hidroponia o 38 continua fora do backstop), e o painel manual de bombas mostra
> "Bomba Irrig." no 38 e deixa o 39 cinza e recusado (§8). Ainda falta: a aba Irrigação e o
> Motor de Regras foram escritos para a estufa.
> Uma propriedade com este perfil ainda não entra em produção.

### 7.5 Nó 99 da `DF/0003` — solo-gotejamento com 4 setores, sem bomba (desde 2026-12-18)

**Env:** `act99_0003_lora` (M360-ACT com Pro Mini 3,3 V/8 MHz e mezanino RFM95W, `cars/DF-0003/no99/nodeConfig.h`; ainda não gravado)
**Perfil:** `M360_ALWAYS_ON`. Partiu do modelo de §7.4 com duas diferenças: um **4º setor** no canal 3 do MUX
e **sem bomba** — a água chega pressurizada, então o A0 (child 38) fica fora. O nó apresenta 5 children.

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Campo `pin` | Pino/canal | Failsafe | Carga |
|---:|---|---|---|---|---|---|---|---|---:|---|
| **21** | `CHILD_ID_FLOW` | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | float, 1 casa | -1 | D3 (INT1) | — | YF-S201 |
| **31** | `CHILD_ID_SOL_A` | `Sol.Setor1` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | 100 | MUX C0 | 600 s | Solenoide, setor 1 |
| **32** | `CHILD_ID_SOL_B` | `Sol.Setor2` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | 101 | MUX C1 | 600 s | Solenoide, setor 2 |
| **33** | `CHILD_ID_SOL_C` | `Sol.Setor3` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | 102 | MUX C2 | 600 s | Solenoide, setor 3 |
| **34** | `CHILD_ID_SOL_D` (= `CHILD_ID_PERIST_A`) | `Sol.Setor4` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | 103 | MUX C3 | 600 s | Solenoide, setor 4 |

`reportIntervalMin` 0, `wakeOnRadio` false e `flags` 0 em todos. Um canal MUX por vez (§7.2): ligar um setor
desliga o anterior.

> **O 34 muda de sentido entre perfis:** na hidroponia é a Peristáltica A (120 s), aqui é a solenoide do
> setor 4 (600 s), no mesmo canal 3 do MUX. Por isso o 34 não decide o perfil no Node-RED (§8.0): quem
> decide é o 39. O `Reconciliador de Irrigacao` vigia o 34 só no perfil `solo-gotejamento`.
>
> **Node-RED ainda não opera esta propriedade por inteiro:** os 4 setores têm botão no `Painel de Válvulas`
> (montado pela apresentação, §8), mas não há automação de rega. Ver §4.1.

### 7.6 Nó 99 da `DF/0002` — uma solenoide, bomba de irrigação e vazão (bomba desde 2026-12-19)

**Env:** `act99_0002_lora` (M360-ACT com Pro Mini 16 MHz e mezanino RFM95W, `cars/DF-0002/no99/nodeConfig.h`)
**Perfil:** `M360_ALWAYS_ON`. O hardware da propriedade é **uma válvula solenoide, a bomba do poço e um sensor de vazão**.
Até 2026-12-18 o nó levava a cópia do perfil hidroponia (21, 31–39), que apresentava 8 relés sem carga.
Partiu do modelo de §7.4 com um setor só, no canal 0 do MUX, e a bomba **intertravada** com a válvula (abaixo).
O nó apresenta 3 children; os relés fora do `NODE_ITEMS[]` ficam desligados pelo `initSensors()`.

| Child | Constante | Label | `kind` | `S_*` | `V_*` | Payload | Campo `pin` | Pino/canal | Failsafe | Carga |
|---:|---|---|---|---|---|---|---|---|---:|---|
| **21** | `CHILD_ID_FLOW` | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | float, 1 casa | -1 | D3 (INT1) | — | YF-S201 |
| **31** | `CHILD_ID_SOL_A` | `Sol.Setor1` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | 100 | MUX C0 | 600 s | Solenoide |
| **38** | `CHILD_ID_BOMBA_IRRIG` (= `CHILD_ID_NFT_PUMP`) | `BombaIrrig` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | bool (`0`/`1`) | `PIN_NFT_PUMP` = A0 | Nativo A0 (porta J4) | 600 s | Bobina do contator da bomba, no quadro existente |

`reportIntervalMin` 0, `wakeOnRadio` false e `flags` 0 em todos. Sem o 39, o Node-RED detecta o perfil
`solo-gotejamento` (§8.0), o `Painel de Válvulas` mostra só o botão do 31 para este gateway e o painel
de bombas mostra "Bomba Irrig." no 38.

**Intertravamento bomba × válvula** (`NODE99_PUMP_NEEDS_VALVE` no `nodeConfig.h`, `applyPumpInterlock()` em
`99nodeReles.cpp`; só esta propriedade define a flag). O nó só liga a bomba para regar o setor da válvula, então
bomba ligada **pelo nó** implica válvula aberta, também no failsafe e com a rede fora do ar. Um comando pode gerar **dois ecos**, e o
do child que o Node-RED não comandou sai primeiro:

| Evento | O que o nó faz | Ecos, na ordem |
|---|---|---|
| ON no 38 com a válvula fechada | Abre a válvula e liga a bomba | `31→1`, `38→1` |
| OFF no 31, ou failsafe do 31, com a bomba ligada | Desliga a bomba e fecha a válvula | `38→0`, `31→0` |
| OFF no 38 | Só a bomba; a válvula fica até o OFF ou o failsafe dela | `38→0` |

A rega contínua fica limitada a 600 s, contados da abertura da válvula.

**Uso manual para outros setores** (requisito do usuário, 2026-12-19): a mesma bomba irriga setores fora do
M360, sem válvula nem vazão medidas. O agricultor a liga pela chave manual do quadro, que aciona o contator
sem passar pelo nó. Nesse modo não há intertravamento, failsafe nem telemetria: o child 38 informa o estado
do **relé do nó**, não o do motor. Não usar o botão "Bomba Irrig." do painel para os outros setores: ele abre
a válvula deste setor e para em 600 s.

---

## 8. Contrato com o Node-RED

Os child IDs abaixo são **endereçados por número fixo** em
[`nodered/flows.json`](nodered/flows.json). Alterá-los no firmware sem atualizar
o flow faz os comandos serem **descartados em silêncio**: `handleMessage()` casa
`childId` exato e não responde a IDs desconhecidos — o sintoma é timeout no
Sincronizador ACK, não erro de log.

| Nó / Child | Onde aparece no flow | Uso |
|---|---|---|
| 99 / 31 | `Controlador Canteiro A`, `Despachante & Feedback Imediato Solenóides`, `Painel de Válvulas (pela apresentação)`, `mqtt out` | Liga/desliga Solenóide A |
| 99 / 32 | `Motor de Regras Canteiro B`, `Despachante & Feedback Imediato Solenóides`, `Painel de Válvulas (pela apresentação)`, `mqtt out` | Liga/desliga Solenóide B |
| 99 / 33 | `Despachante & Feedback Imediato Solenóides`, `Painel de Válvulas (pela apresentação)` (aba *Fluxo 2 - Solenóides*) | Liga/desliga Solenóide C |
| 99 / 34 (só solo-gotejamento de 4 setores) | `Reconciliador de Irrigacao` (backstop de 11 min), `Painel de Válvulas (pela apresentação)` | Solenoide do setor 4 (`DF/0003`, §7.5). Na hidroponia o 34 é peristáltica: o painel de válvulas não o mostra e o Node-RED não o endereça |
| 99 / 31–37 (válvulas) | `Painel de Válvulas (pela apresentação)` (aba *Fluxo 2 - Solenóides*) | Um par Ligar/Desligar por child `S_BINARY` que o Nó 99 do gateway selecionado **apresentou**, com o rótulo da apresentação. Com o 39 apresentado (hidroponia), só 31–33; sem ele (solo-gotejamento), 31–37. Setor novo no `nodeConfig.h` ganha botão na próxima apresentação, sem editar o flow. Os botões fixos de 31–33 continuam ao lado até a conferência no campo |
| 99 / 38 | `Despachante & Feedback Imediato Bombas` (aba *Fluxo 2 - Bombas*), `Reconciliador de Irrigacao` (só no solo-gotejamento) | Liga/desliga Bomba NFT; no perfil solo-gotejamento é a bomba de irrigação, e o `Processador Feedback Visual Bombas` troca o rótulo do botão para "Bomba Irrig." |
| 99 / 39 | `Despachante & Feedback Imediato Bombas` | Liga/desliga Bomba Oxi. No perfil solo-gotejamento o child não existe: os botões ficam cinza ("Sem Oxi (solo)") e o Despachante recusa o comando sem ir ao rádio |
| 99 / 11, 12 | `Filtro Temp/Hum Ar` → gráfico "Clima (Nó 99)" | Só exibição, e só com o Nó 99 no Nano (`nano99_0001`); a M360-ACT não publica esses children. **Não alimentam mais nenhuma lógica** (2026-10-17) |
| 99 / 21 | `Filtro Vazão e Volume` (casa por `type=34`) | Vazão e acúmulo de volume |
| 4 / 1, 11, 12 | `Filtro Clima SolarMini` | Gráficos de clima |
| 4 / 11, 12 | `Coletor Telemetria Canteiro B & Clima` (grava `clima_dht11`), `Radar M360: Contexto 24h` (tópicos `/out/4/11/`, `/out/4/12/`), `Tratar Comandos e Convites Telegram` (`/status`) | **Fonte de clima** desde 2026-10-17: Motor de Regras do Canteiro B, relatório diário e `/status`. O Nó 4 é `LOW_POWER`, então o valor muda a cada intervalo do nó (30 min de fábrica) |
| 1 / 1–6 | `Filtro Umidade Solo Canteiro A` (`type=37`) | Gráficos de solo |
| 2 / 1–6 | `Filtro Umidade Solo Canteiro B` + `Coletor Telemetria Canteiro B & Clima` | Gráficos + irrigação |
| 4 / 255 (e `I_BATTERY_LEVEL`) | `Filtro Bateria SolarMini` — só o Nó 4 (de cada gateway), séries `Nível Bateria (%)` e `Tensão Bateria (V)` com nome fixo | Gráfico de bateria |

Comando MQTT em formato nativo (`M360_NATIVE_MQTT=1`) — ligar a Solenóide A (no gateway `0001` ou `0002`):

```
tópico (gateway 0001):  m360/DF/0001/in/99/31/1/0/2
tópico (gateway 0002):  m360/DF/0002/in/99/31/1/0/2
payload:                1
```

`command 1` = `C_SET` · `type 2` = `V_STATUS`.

### 8.0 Gateway no Node-RED (multi-gateway, desde 2026-11-26)

Cada gateway (`UF/CAR`) é uma propriedade isolada, e os `nodeId` se repetem entre
eles (§1.2). Por isso o Node-RED identifica tudo por **gateway + nó**:

| Regra | Onde |
|---|---|
| A identidade do gateway sai do **tópico** recebido (`gwUf`, `gwCar`, `gwPrefix`) e viaja junto com a mensagem decodificada | `Decodificador Nativo MySensors` |
| `global.mys_nodes`, a mailbox (`m360_mailbox`) e os prazos de rega (`m360_irrig_deadlines`) usam a chave **`"<CAR>:<nodeId>"`**, p.ex. `"0001:99"`. Registro antigo, só com `nodeId`, é descartado e volta na próxima mensagem do nó | `Mapeia nós`, `Sincronizador ACK`, aba Irrigação |
| Todo comando enviado ao `Sincronizador ACK` leva **`gwCar`**. **Sem ele, ou com um gateway que ainda não publicou nada, o comando é rejeitado** — não existe gateway padrão. O prefixo do tópico de saída é o que o próprio gateway publicou (`global.m360_gateways`) | `Sincronizador ACK` |
| O eco de aplicação só confirma comando do **mesmo** gateway; cada gateway tem fila de ACK própria | `Sincronizador ACK` |
| **Caixa Postal com entrega confirmada** (nós `[LP]`, desde 2026-12-17): no despertar, cada comando administrativo sai **um por vez** e só conta como entregue com prova do nó — **child 254: eco do nó com o mesmo valor** (`ack` 0, qualquer `V_VAR*`); demais: ACK de rádio do próprio nó (`transport_ack`). `command_send_failed` (o `MQTT IN Eventos` também alimenta o Sincronizador) ou silêncio de `mailbox_try_ms` (1,2 s) → nova tentativa no mesmo despertar, até `mailbox_max_tries` (3); esgotou → volta para `m360_mailbox` com `retryAfter` (20 s, não sai de novo no mesmo ciclo) e status `mailbox_requeued`. Validade: relé `mailbox_ttl_ms` (30 min); administrativo `mailbox_ttl_admin_ms` (6 h). Relé de nó `[LP]` segue pela fila de ACK. O `Monitor de Falhas` não alerta `command_send_failed` de nó com entrega da Caixa Postal nos últimos 15 s (`global.m360_mailbox_tx`) — o resultado sai como `mailbox_confirmed` / `mailbox_requeued` | `Sincronizador ACK`, `Monitor de Falhas` |
| **Perfil do Nó 99** (desde 2026-12-18): `mys_nodes["<CAR>:99"].perfil` vale `hidroponia` (apresentou o 39), `solo-gotejamento` (sem o 39, apresentou alguma solenoide 31–34 e/ou o 38; §7.4, §7.5 e §7.6) ou `desconhecido`. Sai dos childs apresentados, sem campo no firmware, e só é recalculado na telemetria que vem depois da apresentação. Por isso tirar o 39 do perfil hidroponia muda o perfil detectado. O 34 não decide: é peristáltica na hidroponia e solenoide do setor 4 na `DF/0003`. O child 38 é a Bomba NFT num perfil e a bomba de irrigação no outro: quem trata o 38 consulta `perfil` | `Mapeia nós` |
| `global.m360_gw_principal` (`0001`) é a propriedade da **automação de irrigação**, do `/status` e do Radar. Os demais gateways têm mapa, gráficos, tabela do watchdog, alertas e o painel manual | `Configurações Globais M360` |
| O painel manual (solenoides, bombas e comando administrativo) envia ao gateway do seletor **"Gateway (propriedade)"** (`global.m360_ui_gw`) | aba *Fluxo 2 - Solenóides* |
| O seletor também filtra a page1 (desde 2026-12-18): o **Mapa de Rede** mostra só os cards do gateway selecionado (os selos de status continuam com todos) e os **gráficos** mostram só ele, com o gateway no título (`Nó <GW>/<ID>`). Cada gráfico guarda um histórico por gateway (`hist_<gráfico>_<CAR>`, 7 dias / 3000 pontos); gráfico sem nenhum ponto do gateway fica oculto até chegar o primeiro. Os filtros dos gráficos aceitam todos os gateways; a troca de gateway dispara `Replay Histórico Gráficos` e `Processador do Mapa` pelo link `Troca de Gateway -> Graficos e Mapa`. O seletor é global do servidor: trocar numa tela troca em todas | `Filtro *`, `Salvar Histórico *`, `Replay Histórico Gráficos`, `Processador do Mapa` (aba *ACK Handling*) |
| Watchdog, alerta de OFFLINE/ONLINE e cooldown do Telegram são **por gateway** | `Gateway Status + Watchdog`, `Verifica Gateway Offline`, `Monitor de Falhas` |

`global.mqtt_topic_prefix` **não existe mais** e é apagado pelo `Configurações
Globais M360`. Gateway novo (`0002`, `0003`…) entra sozinho no mapa, no watchdog e
no seletor quando publica pela primeira vez — sem editar o fluxo. Só mudar de
propriedade da automação exige trocar `m360_gw_principal`.

### 8.1 Validação no gateway

O gateway **rejeita** o comando, em vez de repassar algo degradado, quando:

| Rejeição | Motivo |
|---|---|
| Tópico sem exatamente 8 barras | Truncado, ou níveis extras que a assinatura `in/#` também entrega |
| Segmento não numérico | `atoi("xx")` valia 0 e o comando virava `sensorId=0`, descartado pelo nó sem rastro |
| `command` fora de {1, 2, 3} | Só `C_SET`, `C_REQ` e `C_INTERNAL` fazem sentido do gateway para o nó |
| `nodeId`/`sensorId`/`type` fora de 0–255 | — |
| Payload maior que `MAX_PAYLOAD_SIZE` (25) | `MyMessage::set()` truncava em silêncio; nenhum comando legítimo chega perto |
| **`C_SET`/`V_STATUS` com payload diferente de `"0"` ou `"1"`** | O nó resolve com `getBool()`, que faz `atoi()`: `"true"`, `"ON"` ou lixo virariam **0** e **desligariam** o relé, indistinguíveis de um OFF legítimo |

Toda rejeição publica em `m360/{UF}/{CAR}/out/events`:

```json
{"event":"command_rejected","nodeId":99,"details":"payload de V_STATUS deve ser 0 ou 1"}
```

E quando o rádio falha no envio, o evento é `command_send_failed`. Antes, os dois
casos morriam num `println` no Serial e o Node-RED só percebia pelos ~35 s de
timeout do Sincronizador, sem nunca saber a causa. Desde 2026-11-26 o `Monitor de
Falhas` alerta os dois no Telegram, com o gateway de origem.

> Após renumerar children e regravar o nó, disparar **REPRESENT** pelo dashboard:
> o nó `Mapeia nós` só limpa os children antigos do `mys_nodes` nessa mensagem,
> senão os IDs anteriores permanecem como fantasmas.

---

## 9. Escalas e unidades

- **Umidade de solo** (nós 1 e 2): `V_LEVEL` (37) em **ADC bruto 0–1023**, não em
  percentual. Valor alto = solo seco (sensor resistivo). O Motor de Regras do
  Node-RED opera nessa escala:
  - $< 350\text{ ADC}$: Solo saturado / Capacidade de campo (Standby).
  - $350\text{ a }850\text{ ADC}$: Escala contínua de déficit hídrico mapeada em lâmina de reposição líquida ($0\text{ a }3.5\text{ mm}$ com cap de $4.5\text{ mm}$).
  - $\ge 700\text{ ADC}$: Limiar de estresse hídrico crítico (sobrepõe adiamento por chuva).
  - **Só para exibição**, os `Gráficos por Grandeza` (aba *ACK Handling*) mostram o solo em
    **índice relativo %** = `100 × (1023 − ADC) / 1023` (alto = úmido), sem calibração por sonda.
    Não é umidade volumétrica. O Motor de Regras continua em ADC. `V_PERCENTAGE` (3) entra sem conversão.
- **Gráficos por Grandeza:** uma série por child, nome `Nó <id> · <rótulo da apresentação>`, de qualquer nó
  do gateway selecionado, agrupada pelo `V_*`: solo (`V_LEVEL`/`V_PERCENTAGE`), temperatura (`V_TEMP`),
  umidade do ar (`V_HUM`) e bateria (`V_VOLTAGE`). Histórico `hist_g_<grandeza>_<gwCar>` com no máximo
  1 ponto a cada 10 min por série, 7 dias. Mudar o `V_*` de um child muda o gráfico em que ele aparece.
- **Motor Agroclimático do Canteiro B (Open-Meteo + IoT):** clima local do **Nó 4** (V_TEMP °C e V_HUM %, children 11/12), integrado a $ET_0$ FAO-56 Penman-Monteith, VPD, radiação solar, vento e previsão de chuva com corte mínimo de duração $> 3\text{ minutos}$ ($180\text{ s}$) — ver documentação detalhada em [`docs/motor_agroclimatico_manejo360.md`](../../../docs/motor_agroclimatico_manejo360.md).
- **Temperatura** (`V_TEMP`): °C, 1 casa decimal.
- **Umidade do ar** (`V_HUM`): % relativa, 1 casa decimal.
- **Vazão** (nó 99, child 21): `V_FLOW` (34) em **L/min**. Fator do YF-S201:
  `F(Hz) = 7,5 × Q(L/min)`, ou 450 pulsos por litro.
- **Bateria** (child 255): `V_VOLTAGE` (38) em volts, 1 casa decimal.

---

## Apêndice A — Sub-projeto Kit Hélio

Rede separada, com gateway próprio (`d1_mini_kit_helio_gateway`, nó 0). Rádio **fixo em nRF24L01+** (`[kit_helio] flags` em `src/DRY/kit-helio/platformio.ini` = flags comuns sem rádio + `${radio_rf24.flags}`), independente do `radio_flags` da Horta.

| Nó | Env | Child | Constante | Label | `S_*` | `V_*` | Payload | Pino | `reportIntervalMin` |
|---:|---|---:|---|---|---|---|---|---|:---:|
| **11** | `pro16MHz_miniDHT` | 11 | `CHILD_ID_DHT_TEMP` | `Temperatura Ar` | `S_TEMP` | `V_TEMP` (0) | float, 1 casa | `PIN_DHT` | 1 |
| | | 12 | `CHILD_ID_DHT_HUM` | `Umidade Relativa` | `S_HUM` | `V_HUM` (1) | float, 1 casa | `PIN_DHT` | 1 |

---

## Apêndice B — Nós removidos do projeto

| Nó | Diretório | Motivo | Recuperação |
|---:|---|---|---|
| **5** | `src/DRY/horta/nos/05nodeSolo3dNanoMux/` | Removido a pedido: duplicava funcionalmente os nós 1 e 2 (mesmos canteiros, mesmos rótulos `A_*`/`B_*`) e não tinha consumidor no Node-RED | Histórico do git |
| **13** | `src/DRY/nos/13nodeZTS_UmidadeHall/` | ZTS-3002 Modbus RS485 + sensor Hall; apagado em `d169901` sem migração para o layout monorepo | `git checkout 0ccf66a -- src/DRY/nos/13nodeZTS_UmidadeHall` |
| **80** | `src/DRY/nos/80nodeAqua/` | pH, EC, DS18B20, ultrassônico, 4× vazão; mesma causa | `git checkout 0ccf66a -- src/DRY/nos/80nodeAqua` |
