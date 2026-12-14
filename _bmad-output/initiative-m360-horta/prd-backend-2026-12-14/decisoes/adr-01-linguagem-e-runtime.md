---
title: "ADR-01 — Linguagem e runtime do backend"
template: decision-record
status: draft
created: 2026-12-14
updated: 2026-12-14
parent: _bmad-output/initiative-m360-horta/prd-backend-2026-12-14/PRD-Backend.md
supersedes_decision: "D-01 da especificacao-backend-m360.md v1.3"
---

# ADR-01 — Linguagem e runtime do backend

## Status

**Proposto.** Decide: dono do projeto. Necessário antes da história 4.2 (esqueleto do backend).

## Context

O backend substitui o Node-RED (PRD-Backend, CAP-1 a CAP-10). A carga é pequena: menos de 1 mensagem/s por instalação. O trabalho é dominado por espera de E/S: MQTT, banco, Telegram, Open-Meteo e LLM. INV-5 exige um agendador durável. O OKR-4 exige portar os 53 testes do Node-RED, escritos em JavaScript, como vetores.

As ferramentas do repositório são em Python (`nr_deploy.py`, `netdiff.py`, importador JLCPCB). Os testes do Node-RED e o harness (`nr_harness.mjs`) são em JavaScript. O documento ENT-DOC-01 do Manejo360 previa Node.js/Express, mas não está neste repositório, e a taxonomia de tópicos que ele cita não é a do firmware.

## Decision drivers

1. Uma pessoa mantém: menos linguagens no repositório.
2. Simulador, testes de contrato e backend no mesmo stack.
3. Biblioteca MQTT assíncrona madura, com sessão persistente.
4. Portar os testes do Node-RED.

## Options considered

| Opção | A favor | Contra |
|---|---|---|
| **Python 3.12 + asyncio, aiomqtt, FastAPI, SQLAlchemy 2 + Alembic** | Linguagem das ferramentas e do dono; OpenAPI de graça; simulador em Python | Os testes do Node-RED precisam virar vetores neutros (JSON), não código |
| **Node.js/TypeScript (NestJS ou Fastify), mqtt.js** | Os `func` e os testes do Node-RED são JS: portar é quase copiar; coerente com o ENT-DOC-01 | Terceira linguagem de manutenção junto com C++ e Python; tipagem do domínio só com TS bem configurado |
| **Continuar no Node-RED com store `file` e testes** | Zero migração | Não resolve OFF em memória (CB-27) nem auditoria; contraria a iniciativa |

## Decision

We will build the backend in **Python 3.12 with asyncio** (aiomqtt, FastAPI, SQLAlchemy 2, Alembic). Os testes do Node-RED viram vetores JSON `(entrada MQTT, estado, saída esperada)`, lidos pelas duas suítes enquanto houver convivência. [ASSUMPTION: recomendação da v1.3, mantida; não confirmada]

## Consequences

- Mais fácil: um stack para backend, simulador e ferramentas; OpenAPI gerado.
- Mais difícil: os 53 testes não se copiam; cada um vira vetor, e o harness JS precisa ler os mesmos vetores.
- Trabalho novo: formato de vetor comum (também pedido pelo AD-4), na história 4.4.

## Confirmation

A história 4.2 sobe o esqueleto com `/api/health` e conexão MQTT. Os vetores de pelo menos uma aba (ACK) passam nas duas suítes antes da fase 1.
