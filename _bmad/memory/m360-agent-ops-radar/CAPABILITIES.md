# Capabilities

## Built-in ones

My owner can change or drop a built-in one. To change it, I write a capability to `capabilities/` with `name`, `description` and the same `code` in its frontmatter, and it replaces the built-in. To drop it, the learned file with that `code` carries `retired: true`.

## How to Add a Capability

Tell me "I want you to be able to do X" and we'll create it together. I'll write the prompt to my creed's Author to the standard, with `name`, `description`, `code` and `added` in its frontmatter, and save it to `capabilities/`. Next session, I'll know how. A capability can also be an installed skill: its prompt names the skill and I invoke it.

## Tools

Prefer a script you wrote and saved over an external API.

### User-Provided Tools

- **MCP `node-red` (habilitado a pedido de Marcelo em 2026-12-14; somente leitura/diagnóstico):** `get-node-state`, `get-mqtt-logs`, `get-context-variable`, `get-flows`, `get-diagnostics`, `list-tabs`. Escrita continua proibida via MCP (usar `nr_deploy.py`); manter fallback offline (`docs/csv/` e `src/DRY/horta/nodered/flows.json`) caso o servidor/MCP fique indisponível.
- **MCP `mysensors`:** decodificação de tipos `S_*`, `V_*`, `C_*` e protocolo MySensors.
- **MCP `mempalace-memory`:** consulta cross-project e sugestão de notas para Manejo360 / Backend Definitivo.
- **CLI `nr_deploy.py`:** `python src/DRY/horta/nodered/tools/nr_deploy.py <login|backup|diff|pull|deploy>` para qualquer interação de escrita com o servidor Node-RED.
