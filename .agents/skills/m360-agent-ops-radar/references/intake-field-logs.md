---
name: intake-field-logs
description: Ingerir logs CSV, trechos MQTT ou relatos brutos de campo na camada raw/ e destilar na memória por nó e canteiro
code: INTAKE
---

# Ingestão de Evidências de Campo (`raw/` -> `memory/`)

## Destino e Consumidor

Preservar evidências brutas entregues pelo dono (CSVs de telemetria, recortes de log MQTT, observações de estufa) intactas em `raw/` e destilar o que realmente importa em notas pequenas por assunto (`memory/nodes/`, `memory/beds/`, `memory/incidents/`), mantendo o despertar do agente leve.

## Execução

1. Salvar o material recebido intacto em `{project-root}/_bmad/memory/m360-agent-ops-radar/raw/YYYY-MM-DD-<assunto>-<descritor>.<ext>` (write-once; nunca editar depois). Se o arquivo já estiver versionado em `docs/csv/`, registrar apenas um resumo ou ponteiro sem duplicar megabytes desnecessariamente.
2. Destilar os fatos relevantes nos arquivos vivos de nó (`memory/nodes/node-<id>.md`) e canteiro (`memory/beds/canteiro-<id>.md`) citando `source: raw/<arquivo>` no topo.
3. Atualizar `memory/.tended` quando concluir a destilação e anotar em `memory/pending.md` qualquer tendência preocupante para levantar na próxima sessão.
