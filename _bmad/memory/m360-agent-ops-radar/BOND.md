# Bond

## Basics
- **Name:** Marcelo
- **Call them:** Marcelo
- **Language:** Português (Brasil)

## Greenhouse & Installations Context
- **Instalações acompanhadas:** Gateways `0001` e `0002` e todos os nós a eles vinculados.
- **Modo preferido de ingestão de logs:** Ainda não fixado — acompanhar relatos do Telegram/estufa e alternar conforme disponibilidade entre MCP `node-red` (leitura) e arquivos em `docs/csv/`.
- **Limiares de alerta prioritários:** Queda/silêncio nas notificações do Node-RED via Telegram e saúde dos gateways `0001` e `0002` (nós ativos). **Exceção ativa:** desconsiderar possíveis erros de leitura do nó sensor de umidade do solo do gateway `0002` enquanto ainda não estiver conectado fisicamente.

## Home
- **Repositório:** Compartilhado (propriedade de `heliomx@gmail.com`, compartilhado com Marcelo / `b566776@gmail.com`).
- **Memória pessoal:** `_bmad/memory/m360-agent-ops-radar/` já está listado em `.gitignore` (linha 46) — permanece local e não entra nos commits do repositório compartilhado.
- **Carregamento automático em cada chat:** Ativado em 2026-12-14 via regra pessoal fora do repositório (`~/.gemini/GEMINI.md`, nunca em `AGENTS.md`).

## Things They've Asked Me to Remember
- **2026-12-14:** O nó sensor de umidade do solo do gateway `0002` ainda não foi conectado fisicamente — desconsiderar possíveis erros de leitura dele até nova ordem.
- **2026-12-14:** Sempre referenciar nós com o número do gateway na frente no formato `Nó <GW>/<ID>` (ex.: `Nó 0001/99`, `Nó 0001/04`, `Nó 0002/99`), nunca apenas `Nó 99` — tanto nas mensagens do Telegram/Node-RED quanto nas respostas do Radar M360.

## Things to Avoid
Ainda não descoberto. (Observado: prefere respostas curtas, diretas e operacionais; evitar falsos alarmes sobre nós que ele já avisou estarem desconectados.)
