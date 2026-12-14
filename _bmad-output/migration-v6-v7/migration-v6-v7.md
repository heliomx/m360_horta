---
type: migration
title: "Migração BMAD method v6 → v7 — m360_horta"
status: done
completed: 2026-12-14
created: 2026-12-14
module: method
from: "6"
to: "7"
---

# Plano de Migração BMAD `method` (v6 → v7) — `m360_horta`

## 1. Backup e Pré-condições

- **Pasta de backup:** `.v6-v7-migration-backup-20261214-0811/` (contém cópia completa de `_bmad/` pré-limpeza e dos 22 arquivos de `_bmad-output/`, com `.gitignore` contendo `*`).
- **Status do backup:** verificado (`22/22` arquivos de `_bmad-output/` copiados; nunca será commitado, movido ou editado).
- **Status da instalação BMAD v7:** `setup.py --status` em `current: true` (`shared_scripts: current`, `method` `scripts: current`).

---

## 2. Respostas Registradas

| Pergunta | Resposta confirmada | Motivo / Observação |
|---|---|---|
| Pastas de origem (`planning_artifacts` e `implementation_artifacts`) | `_bmad-output/planning-artifacts` (14 arquivos) e `_bmad-output/implementation-artifacts` (8 arquivos); nenhum outro local | Lidas do `_bmad/config.toml` no backup e confirmadas pelo usuário |
| Repositório (`workspace`) | Não — manter tudo no repositório único `m360_horta` (`monorepo`) | Sem separação de histórico git nem movimentação do checkout |
| História em `review` (`3-5-failsafe-sobre-o-tempo-continuo-ligado`) | Migrar direto preservando como plano `in-review` no Épico 3 | Implementada em 2026-10-17; aguarda apenas gravação e teste físico em bancada/campo |
| Spec avulsa (`spec-estabilizar-contratos-configuracao-m360.md`, 2026-06-21) | Mover para `_bmad-output/archive/` | Spec anterior à refatoração atual (`src/DRY/gateway/ngm/` já não existe) |
| Demais build records não iniciados | Sem arquivos individuais de história em `implementation-artifacts/` (todas as 72 histórias vivem em `epics.md` + `sprint-status.yaml`) | Histórias `done` e `backlog` viram entradas em `tickets.toml` (e planos mínimos para as 15 que têm status além de `backlog`, conforme regra de *Build records*) |

---

## 3. Estrutura Alvo (`_bmad-output/`)

- `_bmad-output/initiative-m360-horta/`
  - `initiative-m360-horta.md` — envelope da iniciativa (a partir do PRD 2026-10-17, 61 requisitos `R1..R61` mapeados de `FR-1..FR-61`, restrições, metas `SM-1..SM-7`, `sources:` e `companions:`)
  - `prd-m360_horta-2026-10-17/` — movida inteira de `planning-artifacts/prds/`; arquivo principal `prd.md` renomeado para `prd-m360_horta-2026-10-17.md` (com frontmatter `type`, `title`, `created`)
  - `architecture-m360_horta-2026-10-17/` — movida inteira de `planning-artifacts/architecture/`; arquivo principal `ARCHITECTURE-SPINE.md` renomeado para `architecture-m360_horta-2026-10-17.md` (com frontmatter `type`, `title`, `created`)
  - `implementation-readiness-report-2026-10-17/` — pasta criada para o arquivo plano `implementation-readiness-report-2026-10-17.md` (com frontmatter `type`, `title`, `created`)
  - `deferred-work.md` — movido inalterado de `implementation-artifacts/deferred-work.md`
  - `tickets/`
    - `tickets.toml` — 11 `[[epic]]` na ordem de `epics.md`, com dependências `after` preservadas
    - `epic-<slug>/` (11 pastas de épico, cada uma com `epic-<slug>.md` e `tickets/tickets.toml` + planos aplicáveis)
  - `archive-v6/` — `epics.md` e `sprint-status.yaml` movidos inalterados
- `_bmad-output/backlog/` — criada com `.gitkeep` (sem folhas avulsas pendentes)
- `_bmad-output/archive/` — recebe `spec-estabilizar-contratos-configuracao-m360.md` (inalterado)
- `_bmad-output/migration-v6-v7/migration-v6-v7.md` — este plano e registro de verificação

---

## 4. Mapeamento Completo de Arquivos (22 arquivos de origem)

| Origem (`_bmad-output/...`) | Destino (`_bmad-output/...`) | Ação |
|---|---|---|
| `planning-artifacts/prds/prd-m360_horta-2026-10-17/prd.md` | `initiative-m360-horta/prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md` | `git mv` + garantir `type`/`title`/`created` |
| `planning-artifacts/prds/prd-m360_horta-2026-10-17/*` (7 demais arquivos) | `initiative-m360-horta/prd-m360_horta-2026-10-17/*` | `git mv` (pasta inteira) |
| `planning-artifacts/architecture/architecture-m360_horta-2026-10-17/ARCHITECTURE-SPINE.md` | `initiative-m360-horta/architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md` | `git mv` + garantir `type`/`title`/`created` |
| `planning-artifacts/architecture/architecture-m360_horta-2026-10-17/*` (3 demais arquivos) | `initiative-m360-horta/architecture-m360_horta-2026-10-17/*` | `git mv` (pasta inteira) |
| `planning-artifacts/implementation-readiness-report-2026-10-17.md` | `initiative-m360-horta/implementation-readiness-report-2026-10-17/implementation-readiness-report-2026-10-17.md` | `git mv` + garantir `type`/`title`/`created` |
| `planning-artifacts/epics.md` | `initiative-m360-horta/archive-v6/epics.md` | `git mv` inalterado (convertido na árvore `tickets/`) |
| `implementation-artifacts/sprint-status.yaml` | `initiative-m360-horta/archive-v6/sprint-status.yaml` | `git mv` inalterado (convertido na árvore `tickets/`) |
| `implementation-artifacts/deferred-work.md` | `initiative-m360-horta/deferred-work.md` | `git mv` inalterado |
| `implementation-artifacts/spec-estabilizar-contratos-configuracao-m360.md` | `archive/spec-estabilizar-contratos-configuracao-m360.md` | `git mv` inalterado (arquivada por decisão do usuário) |
| `implementation-artifacts/final-sprint-status.md` | Mantido em `implementation-artifacts/` | Não reconhecido como registro de história atual (relatório legado de 2026-04-01; deixado intocado para decisão do usuário) |
| `implementation-artifacts/integration_test_plan.md` | Mantido em `implementation-artifacts/` | Não reconhecido (plano de teste de integração legado de nós antigos; deixado intocado para decisão do usuário) |
| `implementation-artifacts/review_node_selenoide_vazao.md` | Mantido em `implementation-artifacts/` | Não reconhecido (revisão adversarial avulsa de nó legado `nodeSelenoieVazao`; deixado intocado para decisão do usuário) |
| `implementation-artifacts/prompt_blind_hunter.txt` | Mantido em `implementation-artifacts/` | Não reconhecido (rascunho de prompt de revisão legado; deixado intocado para decisão do usuário) |
| `implementation-artifacts/prompt_edge_case_hunter.txt` | Mantido em `implementation-artifacts/` | Não reconhecido (rascunho de prompt de revisão legado; deixado intocado para decisão do usuário) |

> **Nota sobre os 5 arquivos não reconhecidos:** conforme `migration-1.toml` ("What stays in place"), a migração os mantém no lugar em `implementation-artifacts/` sem alterar nem apagar; movê-los ou arquivá-los posteriormente fica a critério do usuário.

---

## 5. Árvore de Tickets v7 (11 Épicos · 72 Histórias)

> **Regra de Build Records (sem arquivo de história em v6):** conforme `migration-1.toml`, histórias em `backlog` ficam apenas como `[[entry]]` em `tickets.toml` (mantendo critérios originais na descrição). Histórias cujo rastreamento em `sprint-status.yaml` já passou de `backlog` (`done` ou `review`), mas não possuem arquivo individual de build record no v6, recebem um **plano mínimo** (`story-<slug>-plan.md`) com o status mapeado (`done` ou `in-review`), `type: feature` (ou `bugfix` na 3.5), sem `baseline_revision` inventado (listadas como baseline ausente no relatório final) e indicando que o registro original v6 estava ausente.

### 5.1 Épicos (`initiative-m360-horta/tickets/tickets.toml`)

| ID | Slug | Título | Status v7 | `after` | Histórias |
|---|---|---|---|---|---|
| 1 | `epic-rede-de-campo-com-motor-comum` | Rede de campo com motor comum | `done` | — | 6 (`1.1`–`1.6`: todas `done`) |
| 2 | `epic-automacao-do-piloto-no-node-red` | Automação do piloto no Node-RED | `done` | — | 4 (`2.1`–`2.4`: todas `done`) |
| 3 | `epic-placas-m360-em-campo` | Placas M360 em campo | `in-progress` | — | 13 (`3.1`–`3.4` `done`; **`3.5` `in-review`**; `3.6`–`3.13` `backlog`) |
| 4 | `epic-historico-e-vigilancia-confiaveis` | Histórico e vigilância confiáveis | *(backlog)* | — | 13 (`4.0`–`4.12`: todas `backlog`) |
| 5 | `epic-comandos-confirmados-pelo-eco` | Comandos confirmados pelo eco | *(backlog)* | `epic-historico-e-vigilancia-confiaveis` | 7 (`5.1`–`5.7`: todas `backlog`; `5.6` depende de `3.5`) |
| 6 | `epic-irrigacao-duravel-a-b` | Irrigação durável A × B | *(backlog)* | `epic-comandos-confirmados-pelo-eco` | 8 (`6.1`–`6.8`: todas `backlog`) |
| 7 | `epic-avisos-e-relatorios-no-telegram` | Avisos e relatórios no Telegram | *(backlog)* | `epic-irrigacao-duravel-a-x-b` | 3 (`7.1`–`7.3`: todas `backlog`) |
| 8 | `epic-indicadores-do-experimento-e-corte-do-node-red` | Indicadores do experimento e corte do Node-RED | *(backlog)* | `epic-avisos-e-relatorios-no-telegram` | 3 (`8.1`–`8.3`: todas `backlog`) |
| 9 | `epic-radio-por-propriedade-e-gateway-seguro` | Rádio por propriedade e gateway seguro | *(backlog)* | `epic-placas-m360-em-campo` | 4 (`9.1`–`9.4`: todas `backlog`; `9.2` depende de `3.13`) |
| 10 | `epic-varias-propriedades-numa-plataforma` | Várias propriedades numa plataforma | *(backlog)* | `epic-radio-por-propriedade-e-gateway-seguro`, `epic-indicadores-do-experimento-e-corte-do-node-red` | 8 (`10.1`–`10.8`: todas `backlog`) |
| 11 | `epic-pareamento-e-firmware-generico` | Pareamento e firmware genérico | *(backlog)* | `epic-varias-propriedades-numa-plataforma` | 3 (`11.1`–`11.3`: todas `backlog`) |

### 5.2 Histórias com Plano Mínimo Criado (15 histórias com status > `backlog` sem arquivo v6)

- **Épico 1 (`done`):** `1.1` (`story-lib-m360-dry-como-motor-unico-plan.md`), `1.2` (`story-nos-de-solo-1-e-2-plan.md`), `1.3` (`story-no-4-de-clima-solar-plan.md`), `1.4` (`story-no-99-atuador-com-failsafe-plan.md`), `1.5` (`story-gateway-nativo-com-validacao-e-portal-plan.md`), `1.6` (`story-diagnostico-do-enlace-de-radio-plan.md`) — todos `status: done`, `type: feature`.
- **Épico 2 (`done`):** `2.1` (`story-irrigacao-a-por-timer-e-b-plan.md`), `2.2` (`story-confirmacao-pelo-eco-no-sincronizador-plan.md`), `2.3` (`story-fonte-de-clima-no-no-4-plan.md`), `2.4` (`story-telegram-boletim-e-relatorio-diario-plan.md`) — todos `status: done`, `type: feature`.
- **Épico 3 (`in-progress`):** `3.1` (`story-projeto-das-quatro-placas-plan.md`), `3.2` (`story-firmware-comum-da-m360-lp-plan.md`), `3.3` (`story-firmware-da-act-e-da-gw-plan.md`), `3.4` (`story-manutencao-por-ima-nas-tres-placas-plan.md`) — `status: done`, `type: feature`; **`3.5` (`story-failsafe-sobre-o-tempo-continuo-ligado-plan.md`) — `status: in-review`, `type: bugfix`**.
- **Demais 57 histórias (`3.6`–`3.13` e Épicos `4`–`11`):** permanecem como entradas `[[entry]]` em `tickets.toml` sem arquivo de plano, preservando `v6_key`, `covers`, `after`, `description` (com critérios originais) e `verify`.

---

## 6. Reescrita de Caminhos e Configuração

- **Reescritas dentro de `_bmad-output/`:**
  - `initiative-m360-horta/implementation-readiness-report-2026-10-17/implementation-readiness-report-2026-10-17.md`: atualizar `filesIncluded` (`prd`, `architecture`, `epics`) para os novos caminhos (`archive-v6/epics.md`, `prd-m360_horta-2026-10-17/prd-m360_horta-2026-10-17.md`, `architecture-m360_horta-2026-10-17/architecture-m360_horta-2026-10-17.md`).
  - Conferir todos os links internos de `prd-m360_horta-2026-10-17/` e `architecture-m360_horta-2026-10-17/` (preservando `supersedes:` históricos quando apontarem para versões já inexistentes em v6, listando eventuais caminhos já mortos à parte).
- **Referências fora de `_bmad-output/` e `_bmad/`:** busca executada em todo o repositório — **0 ocorrências** de `planning-artifacts` ou `implementation-artifacts`.
- **Configuração `_bmad/`:**
  - Gravar `active_initiative = "initiative-m360-horta"` sob `[core]` em `_bmad/custom/config.user.toml`.
  - `_bmad/config.toml` já tem `core.output_folder = "{project-root}/_bmad-output"` e chaves legadas removidas pelo `migrate_v6.py --clean`.
- **Commits Git:** como a branch atual (`hw/m360-rf-tht`) possui alterações em andamento em `hardware/m360-rf/` e `.agents/skills/`, nenhum arquivo fora de `_bmad-output/` será adicionado a commit. Ao aprovar, diga se prefere que eu **não faça commits automáticos** (deixando você revisar e commitar tudo junto no final) ou que eu faça commits isolados apenas dos passos de `_bmad-output/`. Nunca farei `git push`.

---

## 7. Checklist de Verificação (14/14 aprovados em 2026-12-14)

| # | Item do `migration-1.toml` | Resultado | Evidência |
|---|---|---|---|
| 1 | Todos os 22 arquivos de origem alocados ou listados como deixados no lugar | **PASS** | 17 movidos (`initiative-m360-horta/`, `archive-v6/`, `archive/`) + 5 legados não reconhecidos listados na §4 em `implementation-artifacts/` |
| 2 | Pastas de documentos mantiveram nome v6, todos os arquivos e main file renomeado; `initiative-m360-horta/`, `backlog/` (`.gitkeep`) e `archive/` existem | **PASS** | `prd-m360_horta-2026-10-17/`, `architecture-m360_horta-2026-10-17/`, `implementation-readiness-report-2026-10-17/`, `backlog/.gitkeep`, `archive/` verificados |
| 3 | Versões datadas/numeradas preservadas sob nomes próprios | **PASS** | Nenhuma versão datada foi descartada sem aprovação |
| 4 | `tickets.py status _bmad-output/initiative-m360-horta` sai com código 0 e contagem bate com fontes arquivadas | **PASS** | Exit 0; `total: 72` (`14 done`, `1 review`, `57 planned`) idêntico a `archive-v6/sprint-status.yaml` e `archive-v6/epics.md` |
| 5 | Cada história virou uma entrada, nenhum arquivo de história em épico foi criado e `tickets.py find` resolve todos os 15 planos | **PASS** | `tickets.py find` testado em `1.1`–`1.6`, `2.1`–`2.4`, `3.1`–`3.5` (15/15 resolvidos) |
| 6 | Cada plano tem `type` de build e `status` mapeado (`done`→`done`, `review`→`in-review`), sem baselines inventados | **PASS** | 14 `done` (`feature`) + 1 `in-review` (`3.5`, `bugfix`); baselines ausentes divulgados abaixo |
| 7 | Cobertura completa de `covers` (iniciativa → épicos → entradas) e mapa do PRD 100% coberto | **PASS** | `tickets.py trace`: `clean: true`, `declared: 61`, `uncovered: 0`, `dangling: 0` |
| 8 | Nenhuma pasta pré-release `spec-<slug>/` com `spec-<slug>.md` restante | **PASS** | Não havia pastas 6.13 pré-release; `0` ocorrências |
| 9 | Todos os caminhos vivos em `sources:`, `companions:`, `filesIncluded` e links internos resolvem | **PASS** | Caminhos reescritos no commit `d700734`; referências históricas já mortas em v6 listadas à parte abaixo |
| 10 | `_bmad/custom/config.user.toml` define `active_initiative` e `core.output_folder` resolve para `_bmad-output` | **PASS** | `resolve_config.py`: `core.active_initiative = "initiative-m360-horta"`, `core.output_folder = "{project-root}/_bmad-output"` |
| 11 | Nenhuma chave de configuração de módulo ficou apontando para pasta antiga | **PASS** | Chaves `modules.bmm.*` limpas pelo `migrate_v6.py --clean`; `setup.py --status` em `current: true` |
| 12 | Repositório único mantido, sem rastreamento duplo e `setup.py --status` atual | **PASS** | `monorepo`, `current: true`, `shared_scripts: current` |
| 13 | `.v6-v7-migration-backup-20261214-0811/` mantém os 22 arquivos de `_bmad-output` + `_bmad/` e não entra em nenhum commit | **PASS** | `22/22` arquivos verificados; `git ls-files .v6-v7-migration-backup-20261214-0811` vazio |
| 14 | Plano registra todas as perguntas, respostas, caminho do backup, arquivos e resultados | **PASS** | Registrado nas §§1–7 |

### Baselines ausentes divulgados (15 planos mínimos)
Nenhuma história possuía arquivo de build record individual no v6, portanto nenhum `baseline_revision` foi inferido a partir do `HEAD` atual para os 15 planos mínimos: `1.1`, `1.2`, `1.3`, `1.4`, `1.5`, `1.6`, `2.1`, `2.2`, `2.3`, `2.4`, `3.1`, `3.2`, `3.3`, `3.4` e `3.5`.

### Referências históricas já mortas no v6 (mantidas como histórico, não quebradas pela migração)
- `_bmad-output/planning-artifacts/prd.md` e `docs/prd.md` (PRDs antigos de junho/2026 já removidos antes da migração, citados em `supersedes:` e notas de reconciliação).
- `feat/firmware-generico-autoconfig:_bmad-output/planning-artifacts/architecture/architecture-m360_horta-2026-09-08/ARCHITECTURE-SPINE.md` (referência histórica de outra branch Git).
- `docs/architecture.md` (citado em `supersedes:` no Architecture Spine).

### Commits isolados na branch `hw/m360-rf-tht` (sem `git push`)
- `d9351a9` — `hw(m360-rf): adicionar variantes M360-RF-FS e M360-RF-THT e footprint SMA`
- `98e169a` — `chore(bmad): concluir setup v7, remover skills v6 e registrar plano de migração`
- `ed74716` — `chore(bmad-migrate): step 7 - mover documentos de planejamento para initiative-m360-horta`
- `7e3cf1d` — `chore(bmad-migrate): step 8 - gerar árvore de tickets v7 e arquivar fontes v6`
- `3dec22d` — `chore(bmad-migrate): step 11 - mover deferred-work e arquivar spec avulsa`
- `d700734` — `chore(bmad-migrate): step 13 - reescrever caminhos internos na iniciativa`
