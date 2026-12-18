# Inventário gerado — `DF-0003`

> **Gerado por `src/DRY/horta/tools/inventario_car.py` a partir dos binários. Não editar.**
> Regenerar depois de mudar um `nodeConfig.h`, um `.cpp` de nó ou um env desta pasta.
> O contrato com o Node-RED, os porquês e o failsafe ficam em `src/DRY/horta/inventario.md`.

## Nó 0 — gateway

Envs: `gw_0003_lora` (sem itens).

## Nó 1

Envs: `lp01_0003_lora` — 10 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **1** | `Set1_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch6 | 0 | 1 | false | 0 |
| **2** | `Set2_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch0 | 0 | 1 | false | 0 |
| **3** | `Set2_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch1 | 0 | 1 | false | 0 |
| **4** | `Set3_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch2 | 0 | 1 | false | 0 |
| **5** | `Set3_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch3 | 0 | 1 | false | 0 |
| **6** | `Set4_10cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch4 | 0 | 1 | false | 0 |
| **7** | `Set4_30cm` | `M360_SENSOR` | `S_MOISTURE` | `V_LEVEL` (37) | solo ch5 | 0 | 1 | false | 0 |
| **9** | `T.Solo` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | DS18B20 | 0 | 1 | false | 0 |
| **11** | `T.Ar` | `M360_SENSOR` | `S_TEMP` | `V_TEMP` (0) | DHT temp | 0 | 1 | false | 0 |
| **12** | `UR.Ar` | `M360_SENSOR` | `S_HUM` | `V_HUM` (1) | DHT umid | 0 | 1 | false | 0 |

## Nó 99

Envs: `act99_0003_lora` — 5 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **21** | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | — | 0 | 1 | false | 0 |
| **31** | `Sol.Setor1` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C0 | 0 | 1 | false | 0 |
| **32** | `Sol.Setor2` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C1 | 0 | 1 | false | 0 |
| **33** | `Sol.Setor3` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C2 | 0 | 1 | false | 0 |
| **34** | `Sol.Setor4` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C3 | 0 | 1 | false | 0 |
