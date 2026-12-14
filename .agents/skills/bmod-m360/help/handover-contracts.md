---
title: Contratos de Handoff Cross-Layer — Time M360
when: Ao passar trabalho entre Hardware M360, Firmware M360, Radar M360, Bancada M360 e os especialistas do módulo method
tags: [m360, handoff, contracts, workflow]
related: [custom/m360-mcp-matrix, custom/m360-polyrepo-guide]
---

# Contratos de Handoff Cross-Layer — Time M360

Cada especialista do `bmod-m360` opera em sessão limpa focada na sua camada e entrega um **artefato verificável** para a camada seguinte.

## 1. Handoffs Obrigatórios

| Origem | Destino | Artefato de contrato | Condição de aceite |
|---|---|---|---|
| **Hardware M360** | **Firmware M360** & **Bancada M360** | Netlist exportada + tabela de pinagem + `ARQUITETURA_FAMILIA.md` atualizado | `kicad-cli` ERC 0, DRC 0, `netdiff.py` apenas nas redes previstas e `paridade.py` limpa |
| **Firmware M360** | **Radar M360** & **Bancada M360** | `NODE_ITEMS[]`/`nodeConfig.h` + `inventario.md` atualizado na mesma entrega | `pio run` (envs alvo) + `pio test` + `pio check -e check_m360_dry` + RAM livre >= 512 B |
| **Radar M360** | **Sofia (`bmad-agent-po`)** | Diagnóstico de incidente de campo (template `field-incident`) com causa-raiz classificada | Evidência com timestamps de log MQTT ou CSV; hipóteses separadas de fatos |
| **Bancada M360** | **Engenheiro Chefe (Humano)** | Relatório de bancada/pré-campo (template `bench-test-report`) com veredito GO / NO-GO | 100 % dos critérios P0 e SM-7 medidos com evidência; plano de rollback registrado |

## 2. Regra de Interação Interativa Assistida

- Decisões que alteram 2+ camadas passam primeiro pelo **Conselho Técnico M360** (`bmad-party-mode`, grupo `m360-engineering-council`, de preferência com subagentes independentes).
- Nenhuma gravação em campo, pedido PCBA ou deploy da aba Irrigação (`tab_irrigacao_m360`) ocorre sem aprovação explícita humana após veredito GO da **Bancada M360**.
