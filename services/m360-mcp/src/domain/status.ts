import type { MsgDoc } from './messages.js';
import type { ActuatorDef, PropertyDef } from '../registry.js';
import { parseNativeTopic, topicPrefix } from '../topic.js';
import {
  ACTUATOR_PRESENTATIONS,
  CHILD_DEBUG,
  CHILD_INTERVAL,
  CHILD_NODE,
  C_INTERNAL,
  C_PRESENTATION,
  C_SET,
  I_BATTERY_LEVEL,
  I_SKETCH_NAME,
  I_SKETCH_VERSION,
  V_STATUS,
  V_VAR1,
  V_VOLTAGE,
  formatValue,
  sensorTypeName,
  toNumber,
  valueTypeInfo,
} from '../mysensors.js';
import { formatAge, formatLocal } from './time.js';

/** Gateway sem heartbeat há mais que isso é OFFLINE (RF-WDG-01). */
export const GATEWAY_OFFLINE_S = 120;
/** Sem intervalo conhecido, um nó sem contato há mais que isso é "sem contato". */
export const NODE_DEFAULT_TIMEOUT_S = 2 * 3600;

export interface ChildStatus {
  childId: number;
  label: string | null;
  presentedAs: string | null;
  type: number | null;
  typeLabel: string | null;
  value: string | null;
  display: string | null;
  at: string | null;
  atLocal: string | null;
}

export interface NodeStatus {
  nodeId: number;
  sketch: string | null;
  version: string | null;
  lastSeen: string | null;
  lastSeenLocal: string | null;
  age: string | null;
  status: 'online' | 'sem_contato';
  timeoutS: number;
  intervalMin: number | null;
  batteryV: number | null;
  batteryPct: number | null;
  lastDebug: string | null;
  children: ChildStatus[];
}

export interface ActuatorStatus {
  node: number;
  child: number;
  label: string;
  kind: string;
  state: 'ligado' | 'desligado' | 'desconhecido';
  /** true se o gateway está offline: o estado é o último conhecido, não o atual. */
  stale: boolean;
  since: string | null;
  sinceLocal: string | null;
  onForS: number | null;
  failsafeS: number | null;
  registered: boolean;
}

export interface GatewayStatus {
  online: boolean;
  lastSeen: string | null;
  lastSeenLocal: string | null;
  age: string | null;
  lastHeartbeat: string | null;
  uptimeS: number | null;
  version: string | null;
  wifiRssi: number | null;
  ip: string | null;
}

export interface PropertyStatus {
  property: string;
  name: string;
  controlledBy: string;
  mode: string;
  generatedAt: string;
  gateway: GatewayStatus;
  nodes: NodeStatus[];
  actuators: ActuatorStatus[];
  notes: string[];
}

interface ChildAcc {
  label?: string;
  presented?: number;
  value?: { type: number; raw: string; at: Date };
}

interface NodeAcc {
  lastSeen?: Date;
  sketch?: string;
  version?: string;
  intervalMin?: number;
  batteryV?: number;
  batteryPct?: number;
  lastDebug?: string;
  children: Map<number, ChildAcc>;
  /** eco de aplicação mais recente de V_STATUS por child */
  status: Map<number, { raw: string; at: Date }>;
}

const later = (a: Date | undefined, b: Date): Date => (a && a > b ? a : b);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/**
 * Monta o status da propriedade a partir do último documento de cada tópico.
 * Função pura: `now` vem de fora.
 */
export function buildPropertyStatus(prop: PropertyDef, latest: MsgDoc[], now: Date): PropertyStatus {
  const tz = prop.timezone;
  const prefix = topicPrefix(prop);
  const nodes = new Map<number, NodeAcc>();
  const gw: { lastSeen?: Date; heartbeat?: MsgDoc } = {};

  const nodeAcc = (id: number): NodeAcc => {
    let n = nodes.get(id);
    if (!n) {
      n = { children: new Map(), status: new Map() };
      nodes.set(id, n);
    }
    return n;
  };

  for (const d of latest) {
    if (!d.topic.startsWith(prefix + '/')) continue;
    const rest = d.topic.slice(prefix.length + 1);
    if (rest === 'out' || rest === 'out/events' || rest === 'gateway/status') {
      gw.lastSeen = later(gw.lastSeen, d.receivedAt);
      if (rest === 'out' && d.payload?.['event'] === 'heartbeat') {
        if (!gw.heartbeat || d.receivedAt > gw.heartbeat.receivedAt) gw.heartbeat = d;
      }
      continue;
    }
    const t = parseNativeTopic(d.topic);
    if (!t || t.direction !== 'out') continue;
    // Qualquer mensagem nativa de saída passou pelo gateway.
    gw.lastSeen = later(gw.lastSeen, d.receivedAt);
    // ack=1 é o ACK de transporte fabricado pelo gateway, nunca o nó (spec §2.2).
    if (t.ack === 1 || t.nodeId === 0) continue;

    const n = nodeAcc(t.nodeId);
    n.lastSeen = later(n.lastSeen, d.receivedAt);
    const raw = d.payloadRaw;

    if (t.command === C_INTERNAL && t.childId === CHILD_NODE) {
      if (t.type === I_SKETCH_NAME) n.sketch = raw;
      else if (t.type === I_SKETCH_VERSION) n.version = raw;
      else if (t.type === I_BATTERY_LEVEL) n.batteryPct = toNumber(raw) ?? undefined;
      continue;
    }
    if (t.command === C_PRESENTATION) {
      if (t.childId === CHILD_NODE) continue;
      const c = n.children.get(t.childId) ?? {};
      c.label = raw || c.label;
      c.presented = t.type;
      n.children.set(t.childId, c);
      continue;
    }
    if (t.command !== C_SET) continue;
    if (t.childId === CHILD_NODE && t.type === V_VOLTAGE) {
      n.batteryV = toNumber(raw) ?? undefined;
      continue;
    }
    if (t.childId === CHILD_INTERVAL && t.type === V_VAR1) {
      n.intervalMin = toNumber(raw) ?? undefined;
      continue;
    }
    if (t.childId === CHILD_DEBUG) {
      n.lastDebug = raw;
      continue;
    }
    const c = n.children.get(t.childId) ?? {};
    if (!c.value || d.receivedAt > c.value.at) c.value = { type: t.type, raw, at: d.receivedAt };
    n.children.set(t.childId, c);
    if (t.type === V_STATUS) {
      const prev = n.status.get(t.childId);
      if (!prev || d.receivedAt > prev.at) n.status.set(t.childId, { raw, at: d.receivedAt });
    }
  }

  const iso = (d?: Date): string | null => (d ? d.toISOString() : null);
  const local = (d?: Date): string | null => (d ? formatLocal(d, tz) : null);
  const ageOf = (d?: Date): number | null => (d ? (now.getTime() - d.getTime()) / 1000 : null);

  const gwAge = ageOf(gw.lastSeen);
  const hb = gw.heartbeat?.payload;
  const gateway: GatewayStatus = {
    online: gwAge !== null && gwAge <= GATEWAY_OFFLINE_S,
    lastSeen: iso(gw.lastSeen),
    lastSeenLocal: local(gw.lastSeen),
    age: gwAge === null ? null : formatAge(gwAge),
    lastHeartbeat: iso(gw.heartbeat?.receivedAt),
    uptimeS: num(hb?.['uptime']),
    version: str(hb?.['version']),
    wifiRssi: num(hb?.['wifiRssi']),
    ip: str(hb?.['ip']),
  };

  const nodeList: NodeStatus[] = [...nodes.entries()]
    .sort(([a], [b]) => a - b)
    .map(([nodeId, n]) => {
      const age = ageOf(n.lastSeen);
      // M360Node reenvia sensor sem variação a cada 10 ciclos → 10× o intervalo (spec §2.4).
      const timeoutS = n.intervalMin ? Math.max(600, 10 * n.intervalMin * 60) : NODE_DEFAULT_TIMEOUT_S;
      const children: ChildStatus[] = [...n.children.entries()]
        .sort(([a], [b]) => a - b)
        .map(([childId, c]) => ({
          childId,
          label: c.label ?? null,
          presentedAs: c.presented === undefined ? null : sensorTypeName(c.presented),
          type: c.value?.type ?? null,
          typeLabel: c.value ? valueTypeInfo(c.value.type).label : null,
          value: c.value?.raw ?? null,
          display: c.value ? formatValue(c.value.type, c.value.raw) : null,
          at: iso(c.value?.at),
          atLocal: local(c.value?.at),
        }));
      return {
        nodeId,
        sketch: n.sketch ?? null,
        version: n.version ?? null,
        lastSeen: iso(n.lastSeen),
        lastSeenLocal: local(n.lastSeen),
        age: age === null ? null : formatAge(age),
        status: age !== null && age <= timeoutS ? 'online' : 'sem_contato',
        timeoutS,
        intervalMin: n.intervalMin ?? null,
        batteryV: n.batteryV ?? null,
        batteryPct: n.batteryPct ?? null,
        lastDebug: n.lastDebug ?? null,
        children,
      };
    });

  // Atuadores: os cadastrados, mais os descobertos (eco de V_STATUS ou apresentação de atuador).
  const defs = new Map<string, ActuatorDef & { registered: boolean }>();
  for (const a of prop.actuators) defs.set(`${a.node}:${a.child}`, { ...a, registered: true });
  for (const [nodeId, n] of nodes) {
    for (const [childId, c] of n.children) {
      const isAct = n.status.has(childId) || (c.presented !== undefined && ACTUATOR_PRESENTATIONS.has(c.presented));
      const key = `${nodeId}:${childId}`;
      if (isAct && !defs.has(key)) {
        defs.set(key, {
          node: nodeId,
          child: childId,
          label: c.label ?? `Atuador ${nodeId}/${childId}`,
          kind: 'other',
          failsafeS: null,
          registered: false,
        });
      }
    }
  }

  const actuators: ActuatorStatus[] = [...defs.values()]
    .sort((a, b) => a.node - b.node || a.child - b.child)
    .map((a) => {
      const echo = nodes.get(a.node)?.status.get(a.child);
      const state = !echo ? 'desconhecido' : echo.raw === '1' ? 'ligado' : echo.raw === '0' ? 'desligado' : 'desconhecido';
      const onForS = state === 'ligado' && echo ? Math.round(ageOf(echo.at) ?? 0) : null;
      return {
        node: a.node,
        child: a.child,
        label: nodes.get(a.node)?.children.get(a.child)?.label ?? a.label,
        kind: a.kind,
        state,
        stale: !gateway.online,
        since: iso(echo?.at),
        sinceLocal: local(echo?.at),
        onForS,
        failsafeS: a.failsafeS,
        registered: a.registered,
      };
    });

  const notes: string[] = [];
  if (!gw.lastSeen) notes.push('Nenhuma mensagem deste gateway no banco.');
  else if (!gateway.online) notes.push(`Gateway sem contato há ${gateway.age}: estados mostrados são os últimos conhecidos.`);
  for (const a of actuators) {
    if (a.state === 'ligado' && a.failsafeS !== null && a.onForS !== null && a.onForS > a.failsafeS + 60) {
      notes.push(
        `${a.label} (${a.node}/${a.child}) consta ligado há ${formatAge(a.onForS)}, acima do failsafe de ${a.failsafeS} s: o eco de desligamento pode ter se perdido.`,
      );
    }
  }
  if (prop.controlledBy !== 'm360') notes.push(`Automação desta propriedade: ${prop.controlledBy}. O MCP só lê.`);

  return {
    property: prop._id,
    name: prop.name,
    controlledBy: prop.controlledBy,
    mode: prop.mode,
    generatedAt: now.toISOString(),
    gateway,
    nodes: nodeList,
    actuators,
    notes,
  };
}
