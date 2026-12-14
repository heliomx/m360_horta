---
title: "ADR-02 — Banco de dados do backend"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
supersedes_decision: "D-02 da especificacao-backend-m360.md v1.3"
---

# ADR-02 — Banco de dados do backend

## Status

**Proposto.** Decide: dono do projeto. Necessário antes da história 4.2.

## Context

O backend persiste leituras (~1 M por ano por instalação), log de mensagens (30 dias), comandos com transições, regas, avaliações (288 por dia), contadores e ações agendadas (RNF-02, RNF-12). INV-5 pede que o agendador selecione ações vencidas sem duplicar, mesmo com dois processos. Duas instalações desde o MVP; mais no épico 10. Hoje o estado mora no contexto do Node-RED, talvez só em RAM (CB-51).

## Decision drivers

1. Nenhuma ação agendada perdida ou duplicada (OKR-2).
2. Séries de 7 dias em menos de 1 s (RNF-09).
3. Backup e restauração simples (história 4.11).
4. Operação por uma pessoa no mesmo servidor.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **PostgreSQL 16, `reading` particionada por mês** | `FOR UPDATE SKIP LOCKED` para o agendador; particionamento; TimescaleDB depois sem mudar o modelo | Mais um container e `pg_dump` diário |
| **SQLite** | Um arquivo; zero operação | Um escritor por vez; sem `SKIP LOCKED`; sem particionamento |
| **TimescaleDB desde o início** | Compressão e agregação contínua para séries | Extensão a mais sem necessidade na carga atual |

## Decision

We will use **PostgreSQL 16** com `reading` particionada por mês e o agendador por `SELECT … FOR UPDATE SKIP LOCKED`. TimescaleDB fica disponível como extensão se as séries ficarem lentas. [ASSUMPTION: recomendação da v1.3, mantida; não confirmada]

## Consequences

- Mais fácil: agendador seguro, retenção por partição, consultas de paridade em SQL (plano de migração).
- Mais difícil: backup diário fora do host vira obrigação (história 4.11).
- Custo: um container e um volume persistente.

## Confirmation

Teste de kill (RNF-01) passa com o agendador em PostgreSQL; série de 7 dias em menos de 1 s no simulador com 5 nós.
