---
title: Guia Polyrepo e Memória em 3 Camadas — M360 / Manejo360
when: Ao trabalhar entre múltiplos repositórios (m360_horta, futuro Backend Definitivo, Manejo360) ou decidir onde registrar conhecimento
tags: [m360, polyrepo, memory, workspace]
related: [m360-mcp-matrix]
---

# Guia Polyrepo e Memória em 3 Camadas

## 1. Layout Polyrepo com Antigravity

- **Descoberta de skills:** harnesses que param na raiz `.git` (como o Antigravity) exigem o módulo `bmod-m360` instalado no escopo do usuário ou em cada repositório irmão, separado de `_bmad/`.
- **Configuração compartilhada (`_bmad/`):** hoje `_bmad/` e `_bmad-output/` vivem na raiz de `m360_horta` sem quebrar PlatformIO/KiCad. Quando o repositório irmão (ex.: Backend Definitivo / Manejo360) for criado:
  1. Promover `_bmad/` e `_bmad-output/` para uma pasta pai comum (ou vincular repositórios espalhados com `git config bmad.workspace <caminho-workspace>`).
  2. Configurar os caminhos dos repositórios em `[modules.m360]` (`hardware_repo`, `firmware_repo`, `backend_repo`) via `bmad setup m360` ou `_bmad/custom/config.toml`.
  3. Instalar o pacote `bmod-m360` no repositório irmão (ou globalmente).

## 2. Fronteira das 3 Camadas de Memória

1. **Contrato do Repositório (`AGENTS.md`, `_bmad/custom/rules.toml`, `docs/`, `inventario.md`):** verdade técnica vigente do código, hardware e deploy. Sempre prevalece em caso de conflito com notas antigas.
2. **Sanctum Operacional (`_bmad/memory/m360-agent-ops-radar/`):** memória longitudinal exclusiva do **Radar M360** sobre a operação real da estufa (saúde de nós, histórico de incidentes MQTT/RF, calibrações e `raw/` imutável).
3. **Vault Cross-Project (`mempalace-memory`):** decisões de negócio, arquitetura de família e pesquisa compartilhadas entre `m360_horta`, `Kit Hélio`, `Backend Definitivo` e `Manejo360`. Nunca armazenar código-fonte, procedimentos já versionados ou segredos; sugerir gravação ao usuário antes de chamar `memory_write`.
