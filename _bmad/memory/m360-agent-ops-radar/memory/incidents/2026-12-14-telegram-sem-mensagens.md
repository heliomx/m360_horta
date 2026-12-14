# Incidente 2026-12-14 — Silêncio de mensagens do Node-RED via Telegram

- **Status:** Resolvido em 2026-12-14 10:17 BRT (bot `/start` respondendo + IA Repórter disparado com sucesso via Gemini → Telegram e snapshot D-1 salvo em `m360_daily_metrics_prev`).
- **Reportado por:** Marcelo em 2026-12-14 09:22
- **Evidências ao vivo (2026-12-14 09:36–09:44 BRT):**
  - Teste `/start` no `@m360_IA_reporte_bot` não teve resposta → confirma `TELEGRAM_BOT_TOKEN` ausente/inválido no container `nr.viridiotech.com.br`.
  - `global.telegram_subscribers = undefined` mesmo após boot/redeploy de `4e5859bc77b54931` (`m360_gw_principal = "0001"`) → confirma `TELEGRAM_CHAT_ID` ausente no container.
  - `global.m360_daily_metrics_prev = undefined` → IA Repórter 08:00 falhou (não lia `env.get('GEMINI_API_KEY')`).
  - Alertas perdidos em silêncio hoje: `command_send_failed_0001:99` (07:05:00 BRT) e `ack_fail_0001:99_31` (07:05:35 BRT).

## Correção aplicada e implantada (2026-12-14 09:44 BRT)
- `nr_deploy.py backup` → `diff` → patch em 3 abas seguras (`50fbcdf0053fa19f`, `tab_telegram_bot`, `5f670c411a47a898`, sem tocar em `tab_irrigacao_m360`) → `node --check` em todas as 6 funções → `deploy --tab` → `diff` pós-deploy `(idênticos)` (`rev 8e5f5b31...`) → commit de `src/DRY/horta/nodered/flows.json`:
  - `4e5859bc77b54931`: sincroniza `TELEGRAM_CHAT_ID` e `telegram_subscribers` no store `"file"` + RAM (segredos ficam só em `env`/RAM), sinaliza status vermelho/amarelo se faltar `TELEGRAM_BOT_TOKEN` ou `TELEGRAM_CHAT_ID`.
  - `fn_processa_comandos_telegram`: grava `telegram_subscribers` e `TELEGRAM_CHAT_ID` em `"file"` + RAM.
  - `fn_formatar_boletim_previsao`: lê de `"file"`, ignora `mainChat` vazio/`COLE_AQUI`, bloqueia envio sem destinatário.
  - `fn_monitor_falhas_rede`: envia para todos os `telegram_subscribers` (lendo de `"file"`), escapa Markdown (`_`, `*`, `` ` ``, `[`), bloqueia envio sem token/destinatário, remove fio cross-tab inválido para `d38bdac50abe2782`.
  - `http_telegram_alertas_rede`: saída ligada ao novo debug `debug_tg_alertas_rede` na mesma aba (`50fbcdf0053fa19f`).
  - `0d61733e2abf2137` e `2aa78207a5e244e8`: lê `env.get('GEMINI_API_KEY')`, persiste `m360_daily_metrics_prev` em `"file"`, valida token/destinatários antes do POST.

## Pendência no servidor (ação de Marcelo)
- **2026-12-14 10:12 BRT — Progresso confirmado ao vivo:** Container reiniciou às 10:09:26 BRT (subiu para Node-RED `5.0.10` / Node.js `v24.22.3`). `global.telegram_subscribers` **agora está populado** (`Admin`, `origin: admin`, `10:09:26 BRT`), confirmando que `TELEGRAM_CHAT_ID` foi carregado das env vars do container e que os 3 fluxos HTTP (Monitor de Rede, Irrigação, IA Repórter) já têm destinatário ativo.
- **Motivo do `/start` ainda não responder:** `node-red-contrib-telegrambot` lê o token de `this.credentials.token` (`flows_cred.json`, configurado pela UI do editor Node-RED), ignorando a propriedade `"token": "${TELEGRAM_BOT_TOKEN}"` gravada fora de credenciais em `flows.json`.
- **Ação final (UI do Node-RED):** abrir `https://nr.viridiotech.com.br` → aba **Telegram Bot Interativo** → duplo clique em **Telegram Receiver** → editar config node `m360_IA_reporte_bot` → preencher o campo **Token** (token ativo) → **Update → Done → Deploy** e confirmar status `polling` / teste `/start`.
