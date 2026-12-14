---
ticket: 1
type: feature
status: done
v6_key: "2-1-irrigacao-a-por-timer-e-b"
---

# Plano mínimo (migrado de v6) — Irrigação A por timer e B pelo motor

> Registro de build individual (`2-1-irrigacao-a-por-timer-e-b.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como pesquisador, quero o Canteiro A por horário e o B pelo motor agroclimático, para comparar os dois manejos.

### Critérios de aceite

**Dado** a aba Irrigação em produção
**Quando** dá 07:00 ou 17:00
**Então** o A rega 300 s no child 31
**E** o B é avaliado a cada 5 minutos com o clima do Nó 4 e a previsão do Open-Meteo.
