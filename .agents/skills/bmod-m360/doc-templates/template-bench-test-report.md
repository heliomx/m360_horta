---
title: ""
template: bench-test-report
version: 1.0.0
category: verification
description: "Relatório de bancada física, protocolo de estufa ou auditoria pré-campo com evidências mensuráveis e veredito GO/NO-GO."
not_for: "Revisão de código estática (use bmad-code-review) ou diagnóstico de incidente em produção (use field-incident)."
agents: [m360-agent-bench-qa]
order: fixed
facilitation_order: [scope-and-target, environment-and-instruments, physical-and-electrical-checks, contract-parity-audit, failsafe-and-edge-cases, rollback-plan, verdict, summary]
status: draft
created: ""
updated: ""
---

<!-- purpose: Registrar evidências objetivas de bancada física, contrato cruzado e segurança P0 antes de fabricar PCBs ou realizar corte na estufa. -->

<!-- stance:
  - Cético e baseado em medição real: nenhum item passa por suposição ou compilação isolada.
  - Segurança P0 inegociável: qualquer falha em failsafe, boot de relé ou paridade de contrato resulta em NO-GO.
-->

<!-- opening: Qual placa, firmware, fluxo ou corte está sendo validado, qual versão/commit está sob teste e quais evidências já existem em mãos? -->

<!-- inputs: Commit/env compilado, netlist ou revisão PCB, inventario.md, medições reais de bancada (multímetro, osciloscópio, RTL-SDR, logs de eco) e critérios SM-7 / FRs P0 aplicáveis. -->

<!-- writing:
  - Objetivo e em tabelas verificáveis (Item | Critério | Medido | Evidência | Status).
  - Separar claramente o que foi medido em bancada do que permanece pendente.
  - Sempre concluir com veredito explícito: GO, GO CONDICIONADO ou NO-GO.
-->

<!-- done when: Todos os itens do escopo têm resultado medido ou pendência justificada, a paridade de contratos foi auditada e o veredito GO/NO-GO está respaldado pelas evidências. -->

# {title}

## Table of Contents

## Summary
<!-- built: from the other sections. Veredito final, escopo validado e principais bloqueios ou pendências em 3-4 linhas. -->

## Scope and target
<!-- Qual placa (M360-LP, M360-ACT, M360-GW, M360-RF), env PlatformIO, aba Node-RED ou fase do backend está sob validação, com hash de commit/revisão e critérios SM/FR aplicáveis. -->

## Environment and instruments
<!-- Bancada, fonte de alimentação (5,0 V travados?), instrumentos usados (multímetro, osciloscópio, RTL-SDR, ISP, broker de teste) e condições ambientais. -->

## Physical and electrical checks
<!-- Tabela de checagens físicas/elétricas (pré-PCBA, boot sem relé fechar, trilho 3,3 V sob carga TX+WiFi, corte bandgap 3,0 V, reed switch pela caixa, corrente de sono, banda 915 MHz). -->

## Contract parity audit
<!-- Tabela de paridade cruzada: pinagem da netlist <-> nodeConfig.h / NODE_ITEMS[] <-> src/DRY/horta/inventario.md <-> flows.json / configuração do backend. -->

## Failsafe and edge cases
<!-- Testes de FRs P0: ON repetido sem rearmar failsafe (600 s solenóide / 120 s peristáltica), preempção do MUX com eco prévio, queda de broker/internet, perda de pulso de vazão e reboot. -->

## Rollback plan
<!-- Procedimento testado de retorno aos protótipos ou versão anterior caso surja falha após o corte. -->

## Verdict
<!-- Decisão explícita (GO / GO CONDICIONADO / NO-GO), lista numerada de bloqueadores obrigatórios e condições para liberação em campo. -->
