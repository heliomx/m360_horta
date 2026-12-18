# Inventário gerado — `DF-0001`

> **Gerado por `src/DRY/horta/tools/inventario_car.py` a partir dos binários. Não editar.**
> Regenerar depois de mudar um `nodeConfig.h`, um `.cpp` de nó ou um env desta pasta.
> O contrato com o Node-RED, os porquês e o failsafe ficam em `src/DRY/horta/inventario.md`.

## Nó 0 — gateway

Envs: `d1gw_0001`, `gw_0001` (sem itens).

## Nó 1

Envs: `lp01_0001` — 6 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `A_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch0 | 0 | 1 | false | 0 |
| **2** | `A_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch1 | 0 | 1 | false | 0 |
| **3** | `A_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch2 | 0 | 1 | false | 0 |
| **4** | `A_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch3 | 0 | 1 | false | 0 |
| **5** | `A_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch4 | 0 | 1 | false | 0 |
| **6** | `A_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch5 | 0 | 1 | false | 0 |

Envs: `promini01_0001`, `nano01_0001` — 6 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `A_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A0 | 0 | 1 | false | 0 |
| **2** | `A_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A1 | 0 | 1 | false | 0 |
| **3** | `A_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A2 | 0 | 1 | false | 0 |
| **4** | `A_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A3 | 0 | 1 | false | 0 |
| **5** | `A_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A4 | 0 | 1 | false | 0 |
| **6** | `A_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A5 | 0 | 1 | false | 0 |

## Nó 2

Envs: `lp02_0001` — 6 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `B_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch0 | 0 | 1 | false | 0 |
| **2** | `B_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch1 | 0 | 1 | false | 0 |
| **3** | `B_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch2 | 0 | 1 | false | 0 |
| **4** | `B_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch3 | 0 | 1 | false | 0 |
| **5** | `B_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch4 | 0 | 1 | false | 0 |
| **6** | `B_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch5 | 0 | 1 | false | 0 |

Envs: `nano02_0001` — 6 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `B_1m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A0 | 0 | 1 | false | 0 |
| **2** | `B_1m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A1 | 0 | 1 | false | 0 |
| **3** | `B_3m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A2 | 0 | 1 | false | 0 |
| **4** | `B_3m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A3 | 0 | 1 | false | 0 |
| **5** | `B_5m_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A4 | 0 | 1 | false | 0 |
| **6** | `B_5m_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | A5 | 0 | 1 | false | 0 |

## Nó 4

Envs: `promini04_0001` — 3 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `Temperatura Solo` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | — | 1 | 3 | false | 0 |
| **11** | `Temperatura Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | — | 1 | 3 | false | 0 |
| **12** | `Umidade Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | — | 1 | 3 | false | 0 |

## Nó 99

Envs: `act99_0001`, `act99_0001_rep` — 10 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **21** | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | — | 0 | 1 | false | 0 |
| **31** | `Sol.CanteiroA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C0 | 0 | 1 | false | 0 |
| **32** | `Sol.CanteiroB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C1 | 0 | 1 | false | 0 |
| **33** | `Sol.CanteiroC` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C2 | 0 | 1 | false | 0 |
| **34** | `Perist.SuplA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C3 | 0 | 1 | false | 0 |
| **35** | `Perist.SuplB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C4 | 0 | 1 | false | 0 |
| **36** | `Perist.pH+` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C5 | 0 | 1 | false | 0 |
| **37** | `Perist.pH-` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C6 | 0 | 1 | false | 0 |
| **38** | `BombaNFT` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | A0 | 0 | 1 | false | 0 |
| **39** | `BombaOxi` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | A1 | 0 | 1 | false | 0 |

Envs: `nano99_0001`, `nano99_0001_rep`, `nano99_0001_diag` — 12 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **11** | `Temperatura do Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | D2 | 0 | 1 | false | 0 |
| **12** | `Umidade do Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | D2 | 0 | 1 | false | 0 |
| **21** | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | — | 0 | 1 | false | 0 |
| **31** | `Sol.CanteiroA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C0 | 0 | 1 | false | 0 |
| **32** | `Sol.CanteiroB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C1 | 0 | 1 | false | 0 |
| **33** | `Sol.CanteiroC` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C2 | 0 | 1 | false | 0 |
| **34** | `Perist.SuplA` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C3 | 0 | 1 | false | 0 |
| **35** | `Perist.SuplB` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C4 | 0 | 1 | false | 0 |
| **36** | `Perist.pH+` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C5 | 0 | 1 | false | 0 |
| **37** | `Perist.pH-` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C6 | 0 | 1 | false | 0 |
| **38** | `BombaNFT` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | A0 | 0 | 1 | false | 0 |
| **39** | `BombaOxi` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | A1 | 0 | 1 | false | 0 |
