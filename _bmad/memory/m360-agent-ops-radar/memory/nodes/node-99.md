# Nó 99 — Atuadores & Vazão

## Estado Atual
- **2026-12-14 09:36 BRT:** Marcado como `ONLINE` em `node_connection_states` nos gateways `0001` (`0001:99`) e `0002` (`0002:99`).
- **Alerta crítico não entregue pelo Telegram hoje (2026-12-14):**
  - `07:05:00 BRT` — `command_send_failed` no Gateway `0001` → Nó 99 (rádio do gateway não conseguiu entregar ao próximo salto).
  - `07:05:35 BRT` — `ack_fail` no Gateway `0001` → Nó 99 / **Child 31 (Solenoide Canteiro A)** após 3 tentativas.

## Padrões Observados
- Primeira ocorrência registrada no sanctum; observar se o timeout de 07:05 no Canteiro A se repete nos próximos ciclos de irrigação.

## Pendências
- Verificar fisicamente/no dashboard se a rega das 07:05 do Canteiro A (GW `0001`) falhou completamente e inspecionar enlace de rádio entre GW `0001` e Nó 99.

## History
- **2026-12-14:** Detectada falha de entrega de rádio (`command_send_failed` às 07:05:00) e timeout de ACK (`ack_fail` no Child 31 às 07:05:35) no GW `0001`, mascarados pelo silêncio do Telegram.
