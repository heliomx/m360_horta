---
title: "ADR-03 — Interface web do backend"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
supersedes_decision: "D-03 da especificacao-backend-m360.md v1.3"
---

# ADR-03 — Interface web do backend

## Status

**Proposto.** Decide: dono do projeto. Necessário antes da história 4.10 (painel de leitura e API).

## Context

O painel substitui o Dashboard 2 do Node-RED: controle manual com cores por estado do comando (CB-35), seletor de instalação (CB-36), preempção visível no botão (CB-37), comandos administrativos (CB-38), gráficos de 7 dias, mapa da rede, tabela de vigilância, log MQTT e regas (RF-UI-01 a RF-UI-08). A atualização é em tempo real por SSE (RF-API-02). O celular usa o Telegram; o painel é web responsivo. Uma pessoa mantém.

## Decision drivers

1. Um deploy só, sem pipeline de build pesado.
2. Feedback imediato no clique e cor final só pelo estado do comando.
3. Gráficos de 7 dias fluidos.
4. Manutenção por uma pessoa.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **Páginas servidas pelo backend (templates + HTMX ou Vue leve), uPlot ou ECharts, SSE** | Um deploy; sem build; o estado vem do servidor | Interação rica (zoom, seleção) exige JS à mão |
| **SPA separada (React ou Vue)** | Interação rica, componentes | Segundo projeto, build e deploy |
| **Grafana para tudo** | Gráficos prontos | Não tem controle manual com confirmação; perde CB-35 a CB-38 |

## Decision

We will serve the UI from the backend com templates e HTMX, ou Vue sem build, gráficos em uPlot e atualização por SSE. Grafana fica opcional sobre o mesmo banco, só para análise de longo prazo. [ASSUMPTION: recomendação da v1.3, mantida; não confirmada]

## Consequences

- Mais fácil: um container, sem build; o painel usa a mesma autenticação da API.
- Mais difícil: componentes como o botão com quatro estados se escrevem à mão.
- Trabalho novo: um componente de botão de atuador reutilizado pelas abas de solenóides e bombas.

## Confirmation

Na fase 2, o técnico usa o painel do backend no dia a dia, e os gráficos conferem com os do Node-RED (plano de migração).
