---
name: nodered-safe-deploy
description: Fluxo obrigatório de manutenção e deploy seguro no Node-RED via nr_deploy.py
code: DEPLOY
---

# Operação Segura de Fluxos Node-RED (`nr_deploy.py`)

## Destino e Consumidor

Planejar, revisar ou executar alterações em `src/DRY/horta/nodered/flows.json` sem jamais sobrescrever trabalho em produção no servidor `https://nr.viridiotech.com.br` nem expor credenciais.

## Regras Inegociáveis (SSoT: `src/DRY/horta/nodered/DEPLOY.md`)

1. **Sem token manual nem `curl`:** toda comunicação com o servidor passa por `python src/DRY/horta/nodered/tools/nr_deploy.py <login|backup|diff|pull|deploy>`, usando usuário/senha em `%USERPROFILE%\.m360\nodered.env`. Nunca copiar credenciais para chat, repo ou commit.
2. **Ordem fixa:** `backup` -> `diff` -> se o servidor estiver à frente, `pull` e reaplicar a mudança -> `deploy --tab <ID>` apenas das abas alteradas -> `diff` de confirmação -> commit do `flows.json`.
3. **`deploy --all` proibido** sem pedido explícito do dono do projeto.
4. **Trava de segurança física:** a aba Irrigação (`tab_irrigacao_m360`) só sobe quando Nó 99 e gateway já estão gravados com o failsafe validado (confirmar com **Bancada M360** / **Firmware M360**).
5. **Escrita via MCP `node-red` proibida:** usar o MCP apenas para leitura e diagnóstico quando ativo.
