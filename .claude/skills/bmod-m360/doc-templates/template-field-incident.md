---
title: ""
template: field-incident
version: 1.0.0
category: risk-and-ops
description: "Diagnóstico estruturado de incidente de campo (rede MySensors/MQTT, atuação, telemetria ou Node-RED) com linha do tempo e encaminhamento."
not_for: "Validação pré-campo ou protocolo de bancada (use bench-test-report)."
agents: [m360-agent-ops-radar]
order: fixed
facilitation_order: [symptom-and-impact, telemetry-timeline, root-cause-classification, immediate-containment, handoff-actions, summary]
status: draft
created: ""
updated: ""
---

<!-- purpose: Transformar uma anomalia observada na estufa em diagnóstico auditável com evidências de log e ações direcionadas para o especialista certo ou para Sofia (bmad-agent-po). -->

<!-- stance:
  - Evidência antes de hipótese: distinguir fatos com timestamp de interpretações.
  - Segurança da cultura e dos atuadores em primeiro lugar: verificar se alguma solenóide ou bomba ficou em estado incerto antes de investigar detalhes.
-->

<!-- opening: Qual nó, canteiro ou atuador apresentou anomalia, quando foi percebido e qual fonte de evidência temos agora (MCP Node-RED ao vivo, CSV em docs/csv/ ou relato de campo)? -->

<!-- inputs: Logs MQTT (IN/OUT/events), estado do nó (lastSeen, batteryVoltage, values, childs), histórico no sanctum do Radar M360 e contrato em inventario.md. -->

<!-- writing:
  - Conciso, com linha do tempo em tabela (Horário | Direção/Tópico | Payload | Interpretação).
  - Classificar explicitamente a camada da causa-raiz: Hardware/RF, Firmware, Contrato/Inventário, Node-RED/Backend ou Externo/Energia.
-->

<!-- done when: A linha do tempo está ancorada em registros, a causa-raiz está classificada por camada e cada ação aponta o agente ou ticket responsável. -->

# {title}

## Table of Contents

## Summary
<!-- built: from the other sections. O que ocorreu, impacto na estufa, causa provável e encaminhamento em 2-3 frases. -->

## Symptom and impact
<!-- Nó(s), child ID(s), canteiro afetado, duração do incidente e impacto sobre irrigação, leitura de solo/clima ou alertas. -->

## Telemetry timeline
<!-- Tabela cronológica de eventos IN, OUT, ACK/eco e gateway/status com timestamps e fonte (MCP Node-RED, CSV ou relato). -->

## Root cause classification
<!-- Classificação por camada (Hardware/RF, Firmware, Contrato, Node-RED/Backend, Energia), correlação com ocorrências anteriores no sanctum e hipóteses descartadas. -->

## Immediate containment
<!-- Ação imediata segura (ex.: confirmação de OFF físico/eco, backup antes de qualquer ajuste, sem deploy --all) e estado atual confirmado. -->

## Handoff actions
<!-- Tabela de encaminhamentos: Ação | Camada | Agente destino (Hardware/Firmware/Bancada/Sofia) | Prioridade | Evidência de conclusão. -->
