---
ticket: 5
type: feature
status: done
v6_key: "1-5-gateway-nativo-com-validacao-e-portal"
---

# Plano mínimo (migrado de v6) — Gateway nativo com validação e portal

> Registro de build individual (`1-5-gateway-nativo-com-validacao-e-portal.md`) ausente no v6; este plano mínimo preserva o status `done` registrado em `archive-v6/sprint-status.yaml` (2026-10-17). Sem `baseline_revision` registrado no v6 (não inferido a partir do HEAD atual).

## Escopo e critérios preservados de `epics.md`

Como instalador, quero um gateway que valide comandos e se configure pelo celular, para instalar sem regravar firmware.

### Critérios de aceite

**Dado** o gateway Horta em modo nativo
**Quando** ele recebe um comando com segmento inválido ou payload de `V_STATUS` diferente de `"0"`/`"1"`
**Então** publica `command_rejected` com motivo e não transmite
**E** sem configuração válida, ou com A0 em GND no boot, sobe o AP `M360-Config`
**E** publica heartbeat a cada 60 s e eventos de nó descoberto, perdido e reconectado.
