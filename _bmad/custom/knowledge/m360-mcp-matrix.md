---
title: Matriz e Guardrails de MCPs do Ecossistema M360
when: Ao escolher ou acionar servidores MCP (mempalace-memory, kicad, mysensors, graphify, markitdown, node-red, chrome-devtools) em tarefas do M360 Horta ou Manejo360
tags: [m360, mcp, tooling, governance]
related: [m360-polyrepo-guide]
---

# Matriz e Guardrails de MCPs — M360 Horta / Manejo360

| MCP | Modo de uso permitido | Agentes principais | Guardrail obrigatório |
|---|---|---|---|
| `mempalace-memory` | Leitura obrigatória em decisões cross-project; escrita só sob aprovação | Todos (`m360-*` e `method`) | Conferir data e projeto da nota (notas antigas do Manejo360 não sobrescrevem o SSoT local); score < 0,40 costuma ser ruído |
| `kicad` | Leitura, lint (`find_*`, `list_floating_labels`), catálogo JLCPCB (`get_jlcpcb_part`, `search_jlcpcb_parts`), DSN/SES | `m360-agent-hardware`, `m360-agent-bench-qa` | Proibido `replace_schematic_component` e mutações sem verificação; `kicad-cli` + `netdiff.py` + ERC/DRC 0 são o juiz |
| `mysensors` | Consulta de documentação, `S_*`, `V_*`, `C_*`, configurações de gateway | `m360-agent-firmware`, `m360-agent-ops-radar`, `m360-agent-bench-qa` | Validar contra `lib/M360-DRY` e `src/DRY/horta/inventario.md` |
| `graphify` | Análise de dependências, comunidade e impacto de mudanças | `m360-agent-firmware`, `m360-agent-bench-qa`, `bmad-agent-architect` | Checar se `graphify-out/` existe antes de consultar |
| `markitdown` | Conversão de datasheets PDF (`docs/datasheets/`), relatórios e planilhas | `m360-agent-hardware`, `m360-agent-bench-qa` | Salvar datasheets decisórios em `docs/datasheets/` com índice |
| `node-red` | **Somente leitura e diagnóstico** (`get-node-state`, `get-mqtt-logs`, `get-context-variable`, `get-flows`, `get-diagnostics`) | `m360-agent-ops-radar`, `m360-agent-bench-qa` | Proibido alterar fluxos pelo MCP (deploy só via `nr_deploy.py`). Quando desabilitado no ambiente, operar em modo offline via `docs/csv/` e `flows.json` local |
| `chrome-devtools-mcp` | Auditoria visual e testes de painel web (quando habilitado) | `m360-agent-bench-qa`, `bmad-agent-ux-designer` | Foco no painel do Backend Definitivo (E2) e dashboard Node-RED |
