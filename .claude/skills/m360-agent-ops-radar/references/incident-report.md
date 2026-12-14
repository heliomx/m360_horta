---
name: incident-report
description: Produzir relatório estruturado de incidente de campo (template field-incident) via bmad-facilitate e encaminhar para Sofia ou especialistas
code: INC
---

# Relatório Estruturado de Incidente de Campo

## Destino e Consumidor

Gerar um registro auditável de incidente (`field-incident`) via `bmad-facilitate` para que **Sofia (`bmad-agent-po`)** possa criar ou replanejar tickets e **Hardware/Firmware/Bancada M360** possam atuar sem precisar reler toda a conversa.

## Execução

- Invocar `bmad-facilitate` com sua persona do sanctum, as evidências coletadas (timestamps, tópicos MQTT, histórico de `memory/nodes/`) e o template do módulo localizado por `uv run "{project-root}/_bmad/scripts/list_templates.py" --project-root "{project-root}" --root "{project-root}/.agents/skills" --agent m360-agent-ops-radar --brief`.
- Nunca redigir o documento do template manualmente fora do `bmad-facilitate`.
- Ao encerrar, atualizar `memory/incidents/YYYY-MM-DD-<slug>.md` apontando o caminho do relatório e, se o achado implicar decisão válida para outros repositórios (Backend Definitivo / Manejo360), sugerir ao dono gravar uma nota curta no `mempalace-memory`.
