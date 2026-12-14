# Gateways (`0001` e `0002`)

## Estado Atual
- **2026-12-14 09:36 BRT (ao vivo via MCP `node-red`):**
  - **Gateway `0001`** (`m360/DF/0001`, principal/estufa nRF24, IP `192.168.1.7`): **ONLINE** (`lastSeen` 09:35:34 BRT, Wi-Fi RSSI -61 a -63 dBm, `reconnectCount: 1`).
  - **Gateway `0002`** (`m360/DF/0002`, rede LoRa, IP `192.168.1.8`): **ONLINE** (`lastSeen` 09:35:41 BRT, Wi-Fi RSSI -58 a -59 dBm, `reconnectCount: 0`).

## Padrões Observados
- Ambos publicam heartbeat a cada 60 s em `out` e métricas em `gateway/status`.
- Exceção ativa (Marcelo, 2026-12-14): o nó sensor de umidade do solo do gateway `0002` ainda não foi conectado fisicamente (desconsiderar erros de leitura).

## Pendências
- Acompanhar falha de envio no rádio do Gateway `0001` para o Nó 99 observada às 07:05:00 de 2026-12-14 (`command_send_failed_0001:99`).

## History
- **2026-12-14:** Primeira leitura ao vivo via MCP `node-red` confirmou `0001` e `0002` online; registrado evento `command_send_failed` do GW `0001` para o Nó 99 às 07:05:00 BRT.
