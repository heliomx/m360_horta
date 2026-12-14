# Pending

- **Silêncio de telemetria dos nós físicos (2026-12-14 10:09–10:37 BRT):** 29 min após restart do Node-RED, `116/116` pacotes MQTT recebidos são apenas heartbeats dos gateways `0001` e `0002` — `0` mensagens de `Nó 0001/01`, `Nó 0001/02`, `Nó 0001/04`, `Nó 0001/99` e `Nó 0002/99` (`Nó 0002/01` desconsiderado por estar desconectado). Cruzado com `command_send_failed` (07:05:00) e `ack_fail` Child 31 (07:05:35) no `Nó 0001/99`.
- **Upgrade de container (2026-12-14 10:09 BRT):** Node-RED subiu de `4.1.8` para `5.0.10` (Node.js `v24.22.3`); monitorar se a ausência de `@andreydk1981/node-red-dashboard-2-ui-projector` afeta algum widget do dashboard.
