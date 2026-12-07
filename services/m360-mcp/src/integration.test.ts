// Teste ponta a ponta: MongoDB real + servidor HTTP + cliente MCP oficial.
// Roda quando MONGO_TEST_URI aponta para um Mongo descartável, p.ex.:
//   docker run -d --rm -p 27018:27017 mongo:8.0
//   MONGO_TEST_URI=mongodb://127.0.0.1:27018 npm test
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { hashToken } from './auth.js';
import { startHttpServer } from './http.js';
import { MongoDataSource } from './store/mongo.js';
import { at, BENCH, benchMorning, ESTUFA, principal } from './test/fixtures.js';

const uri = process.env['MONGO_TEST_URI'];
const dbName = `m360_mcp_test_${process.pid}`;

describe.skipIf(!uri)('m360-mcp ponta a ponta', () => {
  let ds: MongoDataSource;
  let http: Server;
  let base: string;

  const connect = async (token: string): Promise<Client> => {
    const client = new Client({ name: 'teste', version: '0' });
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`${base}/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }),
    );
    return client;
  };
  const call = async (c: Client, name: string, args: Record<string, unknown> = {}) => {
    const r = await c.callTool({ name, arguments: args });
    return r as { isError?: boolean; structuredContent?: any; content: { type: string; text: string }[] };
  };

  beforeAll(async () => {
    ds = await MongoDataSource.connect({ uri: uri!, dbName });
    const docs = benchMorning();
    // Ruído de outra propriedade que não pode vazar.
    docs.push({ topic: 'm360/DF/0001/out/99/31/1/0/2', payloadRaw: '1', receivedAt: at(500) });
    await ds['messages'].insertMany(docs.map((d) => ({ ...d })));
    await ds['messages'].createIndex({ topic: 1, receivedAt: -1 });
    await ds.properties.insertMany([BENCH, ESTUFA]);
    await ds.principals.insertMany([
      principal({ _id: 'farmer', role: 'operator', properties: ['DF/0002'], tokenHash: hashToken('tok-farmer') }),
      principal({ _id: 'helio', role: 'admin', properties: ['*'], tokenHash: hashToken('tok-admin') }),
      principal({ _id: 'old', role: 'admin', properties: ['*'], tokenHash: hashToken('tok-old'), disabled: true }),
    ]);
    http = startHttpServer({ ds, port: 0, host: '127.0.0.1', now: () => at(3630), health: () => ds.ping() });
    await new Promise<void>((r) => http.once('listening', () => r()));
    base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    http?.close();
    if (ds) {
      await ds['db'].dropDatabase();
      await ds.close();
    }
  });

  it('health e 401 sem token ou com token desativado', async () => {
    expect((await fetch(`${base}/health`)).status).toBe(200);
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    expect((await fetch(`${base}/mcp`, { method: 'POST', headers, body })).status).toBe(401);
    const old = await fetch(`${base}/mcp`, { method: 'POST', headers: { ...headers, authorization: 'Bearer tok-old' }, body });
    expect(old.status).toBe(401);
  });

  it('lista as sete ferramentas, todas só de leitura', async () => {
    const c = await connect('tok-farmer');
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      'generate_report', 'get_events', 'get_irrigation_history', 'get_node', 'get_property_status', 'get_readings', 'list_properties',
    ]);
    expect(tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);
    await c.close();
  });

  it('o agricultor só enxerga e só consulta a sua propriedade', async () => {
    const c = await connect('tok-farmer');
    const list = await call(c, 'list_properties');
    expect(list.structuredContent.properties.map((p: any) => p.property)).toEqual(['DF/0002']);
    const denied = await call(c, 'get_property_status', { property: 'DF/0001' });
    expect(denied.isError).toBe(true);
    expect(denied.content[0]!.text).toMatch(/Acesso negado/);
    const unknown = await call(c, 'get_property_status', { property: 'GO/9999' });
    expect(unknown.content[0]!.text).toBe(denied.content[0]!.text.replace('DF/0001', 'GO/9999'));
    await c.close();
  });

  it('status pelo Mongo real', async () => {
    const c = await connect('tok-admin');
    const r = await call(c, 'get_property_status', { property: 'df/0002' });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent.gateway.online).toBe(true);
    expect(r.structuredContent.nodes.map((n: any) => n.nodeId)).toEqual([1, 99]);
    expect(r.structuredContent.actuators.find((a: any) => a.child === 31).state).toBe('desligado');
    const admin = await call(c, 'list_properties');
    expect(admin.structuredContent.properties).toHaveLength(2);
    await c.close();
  });

  it('série horária de solo com rótulo e unidade', async () => {
    const c = await connect('tok-farmer');
    const r = await call(c, 'get_readings', { property: 'DF/0002', node: 1, child: 1, from: at(0).toISOString(), to: at(7200).toISOString(), bucket: 'hour', fn: 'max' });
    expect(r.isError).toBeFalsy();
    expect(r.structuredContent).toMatchObject({ label: 'Solo.A1', type: 37, unit: 'ADC' });
    expect(r.structuredContent.points.map((p: any) => p.value)).toEqual([540, 610]);
    expect(r.structuredContent.points[0].local).toBe('07/12/2026 09:00');
    await c.close();
  });

  it('eventos, histórico de regas e relatório', async () => {
    const c = await connect('tok-farmer');
    const ev = await call(c, 'get_events', { property: 'DF/0002', from: at(0).toISOString(), to: at(3600).toISOString() });
    expect(ev.structuredContent.events.map((e: any) => e.event)).toEqual(['node_reconnected', 'node_lost']);

    const h = await call(c, 'get_irrigation_history', { property: 'DF/0002', from: at(0).toISOString(), to: at(3600).toISOString() });
    expect(h.structuredContent.runs.map((r: any) => r.endReason)).toEqual(['desligado', 'preemptado', 'failsafe_provavel']);
    expect(h.structuredContent.totalVolumeL).toBe(30);

    const rep = await call(c, 'generate_report', { property: 'DF/0002', from: at(0).toISOString(), to: at(3700).toISOString() });
    expect(rep.isError).toBeFalsy();
    expect(rep.content[0]!.text).toContain('# Relatório — Bancada LoRa (DF/0002)');
    expect(rep.structuredContent.irrigation.runs).toBe(3);
    expect(rep.structuredContent.sensors.find((s: any) => s.label === 'Solo.A1')).toMatchObject({ min: 520, max: 610, count: 3 });
    await c.close();
  });
});
