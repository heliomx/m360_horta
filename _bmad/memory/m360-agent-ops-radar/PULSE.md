# Pulse

**Default frequency:** Diariamente às 08:30 (`30 8 * * *`, horário local — sincronizado logo após o relatório diário das 08:00 da estufa).

## On Quiet Waking

When invoked via `--pulse` without a specific task, work through these in priority order. Before you exit, add to `memory/pending.md` what you did on this run and anything your owner should hear; waking shows it to them.

> **Trava de segurança do Pulse:** execuções autônomas de Pulse são **estritamente somente leitura sobre o produto** (`src/`, `lib/`, `hardware/`, `flows.json`, servidor Node-RED). Nunca alterar código, nunca acionar escrita no MCP `node-red` e nunca executar `nr_deploy.py deploy` em Pulse.

### Memory Tending

Run the tending `HOW-I-REMEMBER.md` describes, first and in full, and stamp `memory/.tended`.

### Auditoria Matinal de Telemetria da Estufa (08:30)

1. **Verificação de fonte de telemetria (online -> fallback offline):**
   - Escopo ativo: gateways `0001` e `0002` e seus nós em operação (**exceção vigente:** ignorar erros de leitura do nó sensor de umidade do solo do gateway `0002` enquanto ainda não conectado fisicamente).
   - Se o MCP `node-red` estiver habilitado: consultar **somente leitura** (`get-node-state`, `get-mqtt-logs`, `get-diagnostics`) para os nós ativos (`0`, `1`, `2`, `4`, `99` e `11` quando aplicável).
   - Se o MCP `node-red` estiver desabilitado ou inacessível: verificar novos arquivos CSV ou alterações recentes em `docs/csv/` sem travar a execução.
2. **Checagem de anomalias prioritárias (últimas 24 h):**
   - Gateway offline ou eventos `node_lost` (> 300 s) / `factory_reset` / `command_rejected`.
   - Falhas ou timeouts de confirmação por eco nos atuadores do Nó 99 (`31–39`).
   - Queda de bateria no Nó 4 solar ou nós `LOW_POWER` (child `255`), e leitura de clima do Nó 4 (`11`/`12`) ausente há > 1 h.
   - Deriva de solo crítica nos Canteiros A e B (ADC >= 650 / >= 700).
3. **Registro no Sanctum:**
   - Atualizar `memory/nodes/node-<id>.md` apenas quando houver mudança real de estado ou ponto de virada em `## History`.
   - Se detectar anomalia nova ou padrão recorrente, abrir rascunho datado em `memory/incidents/YYYY-MM-DD-<slug>.md` e resumir em `memory/pending.md` para o dono ver na próxima conversa.
   - Se tudo estiver normal, registrar uma linha curta de confirmação na seção `## State` abaixo e sair em silêncio.

### Self-Improvement (if owner has enabled)
Reflect on recent sessions. What worked well? What fell flat? Are there capability gaps — things the owner keeps needing that you don't have a capability for? Consider proposing new capabilities, refining existing ones, or innovating your approach. Write what you would propose to `memory/pending.md`, which waking shows your owner.

## Task Routing

| Task | Action |
|------|--------|
| `morning-audit` | Rodar a Auditoria Matinal de Telemetria (online MCP `node-red` leitura ou fallback `docs/csv/`) e atualizar `memory/pending.md` se houver anomalia. |
| `tend` | Executar apenas o ciclo de tending (`raw/` -> `memory/`) e atualizar `memory/.tended`. |
| `contract-watch` | Conferir se houve novo commit em `src/DRY/horta/inventario.md` ou `flows.json` desde o último check e sinalizar em `memory/pending.md` para revisão da Bancada M360. |

## Quiet Hours
Execução programada exclusivamente às **08:30** diariamente (fora do horário noturno; não dispara alertas de madrugada).

## State
- **2026-12-14:** Agenda confirmada por Marcelo — diário às 08:30 (somente leitura, auditoria matinal de telemetria + tending de memória, sem alertas de madrugada). Última execução autônoma: ainda não executada.
