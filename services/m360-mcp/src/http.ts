import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { hashToken } from './auth.js';
import type { Principal } from './registry.js';
import type { DataSource } from './store/datasource.js';
import { createMcpServer, SERVER_VERSION } from './tools.js';

export interface HttpOptions {
  ds: DataSource;
  port: number;
  host?: string;
  /** Resolve o principal de um token. Padrão: hash sha256 contra m360_principals. */
  resolvePrincipal?: (token: string) => Promise<Principal | null>;
  health?: () => Promise<boolean>;
  log?: (entry: Record<string, unknown>) => void;
  now?: () => Date;
}

const MAX_BODY = 1024 * 1024;

function send(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    const b = c as Buffer;
    size += b.length;
    if (size > MAX_BODY) throw new Error('payload too large');
    chunks.push(b);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : undefined;
}

export function bearer(req: IncomingMessage): string | null {
  const h = req.headers.authorization;
  if (!h) return null;
  const m = /^Bearer\s+(\S+)$/i.exec(h);
  return m ? m[1]! : null;
}

/**
 * Streamable HTTP sem estado: cada requisição autentica, monta um McpServer
 * com o principal embutido e descarta tudo ao terminar. Assim o escopo de
 * propriedades nunca vaza entre clientes.
 */
export function startHttpServer(opts: HttpOptions): Server {
  const resolvePrincipal = opts.resolvePrincipal ?? ((t: string) => opts.ds.findPrincipalByTokenHash(hashToken(t)));
  const now = opts.now ?? (() => new Date());

  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    try {
      if (url.pathname === '/health' && req.method === 'GET') {
        const okDb = opts.health ? await opts.health() : true;
        send(res, okDb ? 200 : 503, { status: okDb ? 'ok' : 'degraded', mongo: okDb, version: SERVER_VERSION });
        return;
      }
      if (url.pathname !== '/mcp') {
        send(res, 404, { error: 'not found' });
        return;
      }
      const token = bearer(req);
      const principal = token ? await resolvePrincipal(token) : null;
      if (!principal || principal.disabled) {
        send(res, 401, { error: 'unauthorized' }, { 'www-authenticate': 'Bearer realm="m360-mcp"' });
        return;
      }
      if (req.method !== 'POST') {
        // Sem sessão, não há stream GET nem DELETE de sessão.
        send(res, 405, { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed.' }, id: null }, { allow: 'POST' });
        return;
      }
      const body = await readJson(req);
      const mcp = createMcpServer({ ds: opts.ds, principal, now, log: opts.log });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on('close', () => {
        void transport.close();
        void mcp.close();
      });
      await mcp.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      opts.log?.({ level: 'error', path: url.pathname, error: msg });
      if (!res.headersSent) send(res, msg === 'payload too large' ? 413 : 400, { error: msg });
    }
  });
  server.listen(opts.port, opts.host ?? '0.0.0.0');
  return server;
}
