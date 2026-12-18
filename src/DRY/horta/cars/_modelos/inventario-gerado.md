# Inventário gerado — `_modelos`

> **Gerado por `src/DRY/horta/tools/inventario_car.py` a partir dos binários. Não editar.**
> Regenerar depois de mudar um `nodeConfig.h`, um `.cpp` de nó ou um env desta pasta.
> O contrato com o Node-RED, os porquês e o failsafe ficam em `src/DRY/horta/inventario.md`.

## Nó 99

Envs: `act99_modelo_solo` — 5 children

| Child | Label | `kind` | `S_*` | `V_*` | Pino | `reportIntervalMin` | Amostras | `wakeOnRadio` | `flags` |
|---:|---|---|---|---|---|:---:|:---:|:---:|:---:|
| **21** | `Vazao.Irrig` | `M360_SENSOR` | `S_WATER` | `V_FLOW` (34) | — | 0 | 1 | false | 0 |
| **31** | `Sol.Setor1` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C0 | 0 | 1 | false | 0 |
| **32** | `Sol.Setor2` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C1 | 0 | 1 | false | 0 |
| **33** | `Sol.Setor3` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | MUX C2 | 0 | 1 | false | 0 |
| **38** | `BombaIrrig` | `M360_ACTUATOR` | `S_BINARY` | `V_STATUS` (2) | A0 | 0 | 1 | false | 0 |
