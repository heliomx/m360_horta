# m360-mcp — servidor MCP do M360 Horta

Serviço que deixa um assistente de IA (Claude do Helio hoje; bot do Telegram do
agricultor depois) consultar e, a partir da fase 2, comandar os nós MySensors de
cada propriedade (`UF/CAR`). Design e decisões:
[proposta de design](https://claude.ai/artifact/GuxibLgP37uJ86hcpxrKo7).

É a semente do backend de [`docs/especificacao-backend-m360.md`](../../docs/especificacao-backend-m360.md)
(decisão de 2026-12-07): as ferramentas espelham os endpoints da §6.2 e
implementam, em MongoDB, o subconjunto que o piloto precisa.

> **Regras de rega automática rodam no gateway** da propriedade, sem depender da
> internet. O backend e este MCP guardam as regras, enviam ao gateway quando mudam
> e leem de volta o que ele executou; não decidem rega automática no servidor.

## Fase 1 (esta versão): só leitura

| Ferramenta | O que devolve |
|---|---|
| `list_properties` | Propriedades que o token enxerga |
| `get_property_status` | Gateway online/offline, nós (último contato, bateria, intervalo), últimos valores, estado de cada atuador pelo eco do nó |
| `get_node` | Children de um nó com rótulo apresentado e último valor |
| `get_readings` | Série de um sensor agregada por hora/dia (ou bruta), na hora local |
| `get_events` | Eventos do gateway (`node_lost`, `command_rejected`, `factory_reset`…) |
| `get_irrigation_history` | Regas reconstruídas pelos ecos (desligado, preemptado, failsafe provável, sem eco de desligamento) com volume estimado |
| `generate_report` | Relatório do período em Markdown e em dados |

Todas são `readOnlyHint`. Nada é publicado no broker nesta fase.

## Dados

- Lê `iot.mqtt_messages`, gravada pelo **mqtt-logger** (não duplica a ingestão).
  Só o contrato nativo (`m360/{UF}/{CAR}/out/{node}/{child}/{cmd}/{ack}/{type}`),
  que é o de todos os gateways hoje. As consultas usam prefixo de tópico ancorado,
  servido pelo índice `{topic, receivedAt}` do mqtt-logger.
- Coleções próprias: `m360_properties` (cadastro) e `m360_principals` (credenciais).
- `ack=1` (ACK de transporte fabricado pelo gateway) nunca conta como estado de atuador.

## Autorização por propriedade

Cada token pertence a um principal com papel (`admin`, `operator`, `viewer`) e
lista de propriedades (`["*"]` = todas). O servidor checa antes de consultar; a
mensagem de negação é a mesma para "não existe" e "não é sua". Propriedade com
`controlledBy: "nodered"` (a estufa `DF/0001`) nunca recebe comando pelo MCP.
O token só existe na saída do `add-principal`; o banco guarda o sha256.

## Rodar

```bash
npm ci && npm run build
export MONGODB_URI=mongodb://...   # ver .env.example
node dist/cli.js seed-properties seeds/properties.json
node dist/cli.js add-principal --id helio --name "Helio" --role admin --properties "*"
#  → imprime o token uma única vez
node dist/index.js http             # Streamable HTTP em :3100/mcp (PORT)
M360_MCP_TOKEN=<token> node dist/index.js stdio   # para uso local
```

Outros comandos: `list-principals`, `disable-principal --id <id>`. Agricultor (fase 4):
`add-principal --id joao --name "João" --role operator --properties "GO/0001" --telegram <chat_id>`.

### Conectar o Claude

Claude Code:

```bash
claude mcp add --transport http m360 https://mcp.viridiotech.com.br/mcp \
  --header "Authorization: Bearer <token>"
```

Claude Desktop (`claude_desktop_config.json`), pelo HTTP com `mcp-remote`:

```json
{ "mcpServers": { "m360": { "command": "npx", "args": ["mcp-remote", "https://mcp.viridiotech.com.br/mcp",
  "--header", "Authorization:${M360_AUTH}"], "env": { "M360_AUTH": "Bearer <token>" } } } }
```

O conector do claude.ai web exige OAuth; fica para a fase 2.

## Deploy no servidor

1. DNS `mcp.viridiotech.com.br` → servidor.
2. Usuário Mongo restrito (no container `mongodb`, como root):
   ```js
   use iot
   db.createRole({ role: "m360mcp", privileges: [
     { resource: { db: "iot", collection: "mqtt_messages" }, actions: ["find"] },
     { resource: { db: "iot", collection: "m360_properties" }, actions: ["find","insert","update","remove","createIndex"] },
     { resource: { db: "iot", collection: "m360_principals" }, actions: ["find","insert","update","remove","createIndex"] }
   ], roles: [] })
   db.createUser({ user: "m360mcp", pwd: "<senha>", roles: ["m360mcp"] })
   ```
3. Copiar esta pasta para `/docker/m360-mcp/` (como o mqtt-logger: `rsync` sem `node_modules`, `dist`, `.env`),
   criar o `.env` a partir do `.env.example` e `docker compose up -d --build`.
4. `docker exec m360-mcp node dist/cli.js seed-properties seeds/properties.json` e `add-principal`.

## Testes

```bash
npm test                                            # unitários (sem banco)
docker run -d --rm -p 27018:27017 mongo:8.0
MONGO_TEST_URI=mongodb://127.0.0.1:27018 npm test   # + ponta a ponta: Mongo, HTTP e cliente MCP
```

## Próximas fases

2. Comando manual seguro: despachante com eco e retentativa, fila por nó, OFF persistido
   para a rega manual, auditoria; simulador de nó; aceite em bancada com `act_99_lora` (`DF/0002`).
3. Regras no gateway: cadastro versionado de regras e parâmetros, envio ao gateway e leitura das decisões dele.
4. Bot do Telegram com escopo por `chat_id` e confirmação em duas etapas.
