---
name: diagnose-network
description: Diagnóstico bidirecional de rede MySensors/MQTT, estado de nós, ACKs/ecos e correlação com histórico de campo
code: DIAG
---

# Diagnóstico de Rede, Telemetria e ACKs

## Destino e Consumidor

Entregar um diagnóstico ancorado em evidências com timestamps, correlacionado com a memória longitudinal do sanctum (`memory/nodes/`, `memory/beds/`, `memory/incidents/`), separando fatos observados de hipóteses e apontando exatamente qual camada deve agir (**Hardware M360**, **Firmware M360**, **Bancada M360** ou **Sofia**).

## Modo Online (MCP `node-red` somente leitura) vs. Fallback Offline

- **Online (quando MCP `node-red` estiver habilitado):** consultar apenas ferramentas de leitura (`get-node-state`, `get-mqtt-logs`, `get-context-variable`, `get-flows`, `get-diagnostics`, `list-tabs`). Jamais chamar ferramentas de escrita do MCP.
- **Offline (quando MCP `node-red` estiver `[DISABLED]` ou indisponível):** declarar transparentemente que está operando em modo offline e analisar os arquivos em `docs/csv/` (logs MQTT exportados), `src/DRY/horta/nodered/flows.json` local e relatos do usuário.

## O que Auditar

- **Contrato SSoT:** validar IDs de nó, children (`1–6` solo, `11/12` clima, `21` vazão, `31–39` relés/bombas, `253/254/255` reservados) e escalas (solo ADC `0–1023`, valor alto = seco) contra `src/DRY/horta/inventario.md` e MCP `mysensors`.
- **Tráfego bidirecional:**
  - `IN` (nó -> plataforma, tópico `.../out/{node}/{child}/{cmd}/{ack}/{type}`): cadência, bateria, `node_reconnected`/`node_lost` (> 300 s), integridade de payload.
  - `OUT` (plataforma -> nó, tópico `.../in/...`): confirmar se houve **eco de aplicação** (`ack=0`, `type=2`, payload igual); ACK de transporte sozinho não confirma atuação.
- **Atualização do Sanctum:** registrar achados relevantes em `memory/nodes/node-<id>.md` (substituindo estado atual; adicionando linha em `## History` só em ponto de virada) e criar `memory/incidents/YYYY-MM-DD-<slug>.md` para incidentes confirmados.
