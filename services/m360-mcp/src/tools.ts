import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { authorize, ForbiddenError, visibleProperties } from './auth.js';
import type { Principal, PropertyDef } from './registry.js';
import type { DataSource } from './store/datasource.js';
import { buildPropertyStatus } from './domain/status.js';
import { buildIrrigationRuns, extractEchoes, extractFlow, integrateVolume, type FlowSample } from './domain/irrigation.js';
import { buildReport } from './domain/report.js';
import { formatLocal, PERIOD_PRESETS, resolveRange, type PeriodPreset } from './domain/time.js';
import { nativeOutRegex, parsePropertyKey, propertyKey, topicPrefix, escapeRegex } from './topic.js';
import { C_SET, V_FLOW, V_STATUS, valueTypeInfo } from './mysensors.js';

export const SERVER_NAME = 'm360-mcp';
export const SERVER_VERSION = '0.1.0';

export interface ToolContext {
  ds: DataSource;
  principal: Principal;
  now: () => Date;
  log?: (entry: Record<string, unknown>) => void;
}

const INSTRUCTIONS = `Servidor MCP do M360 Horta: sistema de irrigação com nós MySensors em campo.
- Cada propriedade é um gateway, identificado por "UF/CAR" (ex.: "DF/0002"). Comece por list_properties.
- Horários vêm em ISO (UTC) e em hora local da propriedade (campos *Local). Responda ao usuário na hora local.
- Umidade de solo dos Nós 1 e 2 é V_LEVEL em ADC bruto 0–1023: valor ALTO = solo SECO. Abaixo de ~350 é solo saturado; a partir de ~700 é estresse hídrico.
- Vazão em L/min (hidrômetro YF-S201 no Nó 99, child 21). Volumes são estimativas por integração.
- Atuadores do Nó 99: 31–33 solenóides de gotejamento (failsafe 600 s no próprio nó), 34–37 peristálticas (120 s), 38–39 bombas NFT (sem limite). Só um canal 31–37 liga por vez.
- Estado de atuador vem do eco do nó; o ACK de transporte do gateway não confirma nada. Se o gateway estiver offline, o estado é o último conhecido (stale = true).
- A propriedade com controlledBy = "nodered" (estufa) é automatizada pelo Node-RED: aqui só leitura.
- Esta versão só lê dados e gera relatórios; comandos de rega chegam na fase 2. As regras automáticas vão rodar no gateway da propriedade.`;

const propertyArg = z
  .string()
  .describe('Propriedade no formato "UF/CAR", p.ex. "DF/0002". Use list_properties para ver as disponíveis.');
const periodArgs = {
  period: z.enum(PERIOD_PRESETS).optional().describe('Período relativo a agora: 1h, 6h, 24h, 7d, 30d ou 90d.'),
  from: z.string().optional().describe('Início ISO 8601 (alternativa a period).'),
  to: z.string().optional().describe('Fim ISO 8601; padrão agora.'),
};

function ok(data: unknown, text?: string): CallToolResult {
  return {
    content: [{ type: 'text', text: text ?? JSON.stringify(data, null, 2) }],
    structuredContent: data as Record<string, unknown>,
  };
}

function fail(message: string): CallToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}

async function loadProperty(ctx: ToolContext, input: string): Promise<PropertyDef> {
  const ref = parsePropertyKey(input);
  const notFound = new ForbiddenError(`Propriedade ${input} não encontrada ou fora do seu acesso.`);
  if (!ref) throw notFound;
  const prop = await ctx.ds.getProperty(propertyKey(ref));
  if (!prop) throw notFound;
  authorize(ctx.principal, 'read', prop);
  return prop;
}

function wrap<A>(ctx: ToolContext, name: string, fn: (args: A) => Promise<CallToolResult>) {
  return async (args: A): Promise<CallToolResult> => {
    const started = Date.now();
    try {
      const res = await fn(args);
      ctx.log?.({ tool: name, principal: ctx.principal._id, args, ok: !res.isError, ms: Date.now() - started });
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      ctx.log?.({ tool: name, principal: ctx.principal._id, args, ok: false, error: msg, ms: Date.now() - started });
      if (err instanceof ForbiddenError) return fail(`Acesso negado: ${msg}`);
      return fail(`Erro: ${msg}`);
    }
  };
}

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

export function createMcpServer(ctx: ToolContext): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION }, { instructions: INSTRUCTIONS });

  server.registerTool(
    'list_properties',
    {
      title: 'Listar propriedades',
      description: 'Propriedades (gateways UF/CAR) que esta credencial pode ver, com nome, quem as automatiza e o modo de irrigação.',
      inputSchema: {},
      annotations: READ_ONLY,
    },
    wrap(ctx, 'list_properties', async () => {
      authorize(ctx.principal, 'read');
      const props = visibleProperties(ctx.principal, await ctx.ds.listProperties());
      return ok({
        properties: props.map((p) => ({
          property: p._id,
          name: p.name,
          controlledBy: p.controlledBy,
          mode: p.mode,
          actuators: p.actuators.length,
        })),
      });
    }),
  );

  server.registerTool(
    'get_property_status',
    {
      title: 'Status da propriedade',
      description:
        'Situação atual: gateway online/offline, cada nó com último contato e bateria, valores mais recentes dos sensores e estado de cada atuador (válvulas e bombas).',
      inputSchema: { property: propertyArg },
      annotations: READ_ONLY,
    },
    wrap(ctx, 'get_property_status', async ({ property }: { property: string }) => {
      const prop = await loadProperty(ctx, property);
      const latest = await ctx.ds.latestByTopic(prop);
      return ok(buildPropertyStatus(prop, latest, ctx.now()));
    }),
  );

  server.registerTool(
    'get_node',
    {
      title: 'Detalhe de um nó',
      description: 'Children de um nó com rótulo apresentado, tipo e último valor, mais bateria, intervalo e firmware.',
      inputSchema: { property: propertyArg, node: z.number().int().min(1).max(254).describe('ID do nó (1–254).') },
      annotations: READ_ONLY,
    },
    wrap(ctx, 'get_node', async ({ property, node }: { property: string; node: number }) => {
      const prop = await loadProperty(ctx, property);
      const status = buildPropertyStatus(prop, await ctx.ds.latestByTopic(prop), ctx.now());
      const n = status.nodes.find((x) => x.nodeId === node);
      if (!n) return fail(`O nó ${node} nunca enviou dados pela propriedade ${prop._id}.`);
      return ok({ property: prop._id, gatewayOnline: status.gateway.online, node: n });
    }),
  );

  server.registerTool(
    'get_readings',
    {
      title: 'Série de leituras',
      description:
        'Série temporal de um sensor (nó + child) num período, agregada por hora ou dia (ou bruta). Sem "type", usa o tipo da última leitura do child.',
      inputSchema: {
        property: propertyArg,
        node: z.number().int().min(1).max(254),
        child: z.number().int().min(0).max(255),
        type: z.number().int().min(0).max(255).optional().describe('V_* da leitura (ex.: 0 temperatura, 37 solo, 34 vazão).'),
        ...periodArgs,
        bucket: z.enum(['raw', 'hour', 'day']).default('hour'),
        fn: z.enum(['avg', 'min', 'max', 'last', 'count']).default('avg'),
      },
      annotations: READ_ONLY,
    },
    wrap(
      ctx,
      'get_readings',
      async (a: {
        property: string;
        node: number;
        child: number;
        type?: number;
        period?: PeriodPreset;
        from?: string;
        to?: string;
        bucket: 'raw' | 'hour' | 'day';
        fn: 'avg' | 'min' | 'max' | 'last' | 'count';
      }) => {
        const prop = await loadProperty(ctx, a.property);
        const range = resolveRange(a, ctx.now(), '24h');
        // Rótulo apresentado pelo nó e, se faltar, o tipo da última leitura do child.
        const status = buildPropertyStatus(prop, await ctx.ds.latestByTopic(prop), ctx.now());
        const c = status.nodes.find((n) => n.nodeId === a.node)?.children.find((x) => x.childId === a.child);
        const label = c?.label ?? null;
        const type = a.type ?? c?.type ?? undefined;
        if (type === undefined) return fail(`Sem leituras do nó ${a.node}, child ${a.child}; informe "type".`);
        const limit = 2000;
        const points = await ctx.ds.series(prop, {
          nodeId: a.node,
          childId: a.child,
          type,
          from: range.from,
          to: range.to,
          bucket: a.bucket,
          fn: a.fn,
          timezone: prop.timezone,
          limit,
        });
        const info = valueTypeInfo(type);
        return ok({
          property: prop._id,
          node: a.node,
          child: a.child,
          label,
          type,
          quantity: info.label,
          unit: info.unit,
          bucket: a.bucket,
          fn: a.fn,
          from: range.from.toISOString(),
          to: range.to.toISOString(),
          truncated: points.length >= limit,
          points: points.map((p) => ({
            t: p.t.toISOString(),
            local: formatLocal(p.t, prop.timezone),
            value: Math.round(p.value * 100) / 100,
            count: p.count,
          })),
        });
      },
    ),
  );

  server.registerTool(
    'get_events',
    {
      title: 'Eventos do gateway',
      description:
        'Eventos publicados pelo gateway em .../out/events no período: node_lost, node_reconnected, command_rejected, command_send_failed, factory_reset etc.',
      inputSchema: {
        property: propertyArg,
        ...periodArgs,
        event: z.string().optional().describe('Filtra por nome do evento.'),
        limit: z.number().int().min(1).max(500).default(100),
      },
      annotations: READ_ONLY,
    },
    wrap(
      ctx,
      'get_events',
      async (a: { property: string; period?: PeriodPreset; from?: string; to?: string; event?: string; limit: number }) => {
        const prop = await loadProperty(ctx, a.property);
        const range = resolveRange(a, ctx.now(), '24h');
        const topic = new RegExp(`^${escapeRegex(topicPrefix(prop))}/out/events$`);
        const docs = await ctx.ds.messagesInRange(topic, range.from, range.to, 5000);
        const events = docs
          .map((d) => ({
            at: d.receivedAt.toISOString(),
            local: formatLocal(d.receivedAt, prop.timezone),
            event: typeof d.payload?.['event'] === 'string' ? (d.payload['event'] as string) : 'desconhecido',
            nodeId: typeof d.payload?.['nodeId'] === 'number' ? (d.payload['nodeId'] as number) : null,
            details: d.payload?.['details'] ?? null,
          }))
          .filter((e) => !a.event || e.event === a.event);
        return ok({
          property: prop._id,
          from: range.from.toISOString(),
          to: range.to.toISOString(),
          total: events.length,
          events: events.slice(-a.limit).reverse(),
        });
      },
    ),
  );

  const loadRuns = async (prop: PropertyDef, from: Date, to: Date) => {
    // Busca 1 h antes do início para pegar regas que começaram antes da janela.
    const lookFrom = new Date(from.getTime() - 3600_000);
    const echoDocs = await ctx.ds.messagesInRange(
      nativeOutRegex(prop, { command: C_SET, ack: 0, type: V_STATUS }),
      lookFrom,
      to,
      20_000,
    );
    const flowByKey = new Map<string, FlowSample[]>();
    for (const f of prop.flow) {
      const docs = await ctx.ds.messagesInRange(
        nativeOutRegex(prop, { nodeId: f.node, childId: f.child, command: C_SET, ack: 0, type: V_FLOW }),
        lookFrom,
        to,
        50_000,
      );
      flowByKey.set(`${f.node}:${f.child}`, extractFlow(docs, f));
    }
    const echoes = extractEchoes(echoDocs);
    const onsets = echoes.filter((e) => e.on).map((e) => e.at);
    const runs = buildIrrigationRuns(prop, echoes, flowByKey, ctx.now()).filter(
      (r) => (r.endedAt === null || new Date(r.endedAt) >= from) && new Date(r.startedAt) < to,
    );
    let totalVolumeL: number | null = null;
    if (prop.flow.length) {
      totalVolumeL = 0;
      for (const s of flowByKey.values()) totalVolumeL += integrateVolume(s, from, to, onsets);
      totalVolumeL = Math.round(totalVolumeL * 10) / 10;
    }
    return { runs, totalVolumeL };
  };

  server.registerTool(
    'get_irrigation_history',
    {
      title: 'Histórico de regas',
      description:
        'Regas reconstruídas pelos ecos dos atuadores: início, duração, como terminou (desligado, preemptado, failsafe provável, sem eco de desligamento, em andamento) e volume estimado.',
      inputSchema: { property: propertyArg, ...periodArgs },
      annotations: READ_ONLY,
    },
    wrap(ctx, 'get_irrigation_history', async (a: { property: string; period?: PeriodPreset; from?: string; to?: string }) => {
      const prop = await loadProperty(ctx, a.property);
      const range = resolveRange(a, ctx.now(), '7d');
      const { runs, totalVolumeL } = await loadRuns(prop, range.from, range.to);
      return ok({ property: prop._id, from: range.from.toISOString(), to: range.to.toISOString(), totalVolumeL, runs });
    }),
  );

  server.registerTool(
    'generate_report',
    {
      title: 'Relatório da propriedade',
      description:
        'Relatório do período (padrão últimas 24 h) em Markdown e em dados: disponibilidade do gateway, regas e água, mín/média/máx de cada sensor, eventos e nós sem contato.',
      inputSchema: { property: propertyArg, ...periodArgs },
      annotations: READ_ONLY,
    },
    wrap(ctx, 'generate_report', async (a: { property: string; period?: PeriodPreset; from?: string; to?: string }) => {
      const prop = await loadProperty(ctx, a.property);
      const range = resolveRange(a, ctx.now(), '24h');
      const [latest, stats, events, heartbeats, irr] = await Promise.all([
        ctx.ds.latestByTopic(prop),
        ctx.ds.numericStats(prop, range.from, range.to),
        ctx.ds.eventCounts(prop, range.from, range.to),
        ctx.ds.countHeartbeats(prop, range.from, range.to),
        loadRuns(prop, range.from, range.to),
      ]);
      const report = buildReport({
        status: buildPropertyStatus(prop, latest, ctx.now()),
        timezone: prop.timezone,
        range,
        runs: irr.runs,
        totalVolumeL: irr.totalVolumeL,
        stats,
        events,
        heartbeats,
      });
      return ok(report, report.markdown);
    }),
  );

  return server;
}
