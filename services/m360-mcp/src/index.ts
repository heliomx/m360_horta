#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { hashToken } from './auth.js';
import { loadConfig } from './config.js';
import { startHttpServer } from './http.js';
import { MongoDataSource } from './store/mongo.js';
import { createMcpServer, SERVER_VERSION } from './tools.js';

// Log em JSON no stderr: no modo stdio o stdout é o canal do protocolo.
const log = (entry: Record<string, unknown>): void => {
  process.stderr.write(JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n');
};

async function main(): Promise<void> {
  const mode = process.argv[2] ?? 'http';
  const cfg = loadConfig();
  const ds = await MongoDataSource.connect({ uri: cfg.mongoUri, dbName: cfg.mongoDb, messagesCollection: cfg.messagesCollection });

  if (mode === 'stdio') {
    // Mesmo no stdio exige um token: o escopo de propriedades vale também localmente.
    const token = process.env['M360_MCP_TOKEN'];
    const principal = token ? await ds.findPrincipalByTokenHash(hashToken(token)) : null;
    if (!principal) throw new Error('Modo stdio: defina M360_MCP_TOKEN com um token válido (veja "cli add-principal").');
    const server = createMcpServer({ ds, principal, now: () => new Date(), log });
    await server.connect(new StdioServerTransport());
    log({ level: 'info', msg: 'm360-mcp stdio', version: SERVER_VERSION, principal: principal._id });
    return;
  }

  const http = startHttpServer({ ds, port: cfg.port, host: cfg.host, health: () => ds.ping(), log });
  log({ level: 'info', msg: 'm360-mcp http', version: SERVER_VERSION, port: cfg.port });
  const stop = (): void => {
    http.close();
    void ds.close().finally(() => process.exit(0));
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((err: unknown) => {
  log({ level: 'fatal', error: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
