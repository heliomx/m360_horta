import type { MsgDoc } from '../domain/messages.js';
import type { Principal, PropertyDef } from '../registry.js';

export const T0 = new Date('2026-12-07T12:00:00.000Z'); // 09:00 em Brasília

export const at = (offsetS: number): Date => new Date(T0.getTime() + offsetS * 1000);

export function msg(topic: string, payloadRaw: string, offsetS: number, payload?: Record<string, unknown>): MsgDoc {
  return { topic, payloadRaw, receivedAt: at(offsetS), ...(payload ? { payload } : {}) };
}

const out = (rest: string): string => `m360/DF/0002/out/${rest}`;

function actuators(): PropertyDef['actuators'] {
  return [
    { node: 99, child: 31, label: 'Sol.CanteiroA', kind: 'solenoid', failsafeS: 600, muxGroup: '99-mux', bed: 'A' },
    { node: 99, child: 32, label: 'Sol.CanteiroB', kind: 'solenoid', failsafeS: 600, muxGroup: '99-mux', bed: 'B' },
    { node: 99, child: 34, label: 'Perist.SuplA', kind: 'peristaltic', failsafeS: 120, muxGroup: '99-mux' },
    { node: 99, child: 38, label: 'BombaNFT', kind: 'pump', failsafeS: null },
  ];
}

export const BENCH: PropertyDef = {
  _id: 'DF/0002',
  uf: 'DF',
  car: '0002',
  name: 'Bancada LoRa',
  controlledBy: 'm360',
  mode: 'manual',
  timezone: 'America/Sao_Paulo',
  actuators: actuators(),
  flow: [{ node: 99, child: 21 }],
};

export const ESTUFA: PropertyDef = { ...BENCH, _id: 'DF/0001', car: '0001', name: 'Estufa', controlledBy: 'nodered', mode: 'auto' };

export function principal(over: Partial<Principal> = {}): Principal {
  return {
    _id: 'p',
    name: 'Teste',
    role: 'viewer',
    properties: ['DF/0002'],
    tokenHash: 'x',
    createdAt: T0,
    ...over,
  };
}

/**
 * Uma manhã de bancada: apresentação dos nós, leituras de solo, rega do Canteiro A
 * desligada pelo comando, rega do B preemptada pelo A, e uma rega que só termina no failsafe.
 */
export function benchMorning(): MsgDoc[] {
  const d: MsgDoc[] = [];
  // Gateway: heartbeats a cada 60 s durante 1 h, e um evento.
  for (let s = 0; s <= 3600; s += 60) {
    d.push(msg('m360/DF/0002/out', '{}', s, { nodeId: 0, command: 3, type: 22, event: 'heartbeat', uptime: 1000 + s, wifiRssi: -61, ip: '10.0.0.7', version: '2.3.2' }));
  }
  d.push(msg('m360/DF/0002/out/events', '{}', 100, { event: 'node_lost', nodeId: 1, timestamp: 1100 }));
  d.push(msg('m360/DF/0002/out/events', '{}', 400, { event: 'node_reconnected', nodeId: 1, timestamp: 1400 }));

  // Nó 1 (solo): apresentação, sketch, bateria, intervalo e leituras.
  d.push(msg(out('1/255/3/0/11'), 'lpNode', 0));
  d.push(msg(out('1/255/3/0/12'), '2.0', 0));
  d.push(msg(out('1/1/0/0/35'), 'Solo.A1', 0));
  d.push(msg(out('1/2/0/0/35'), 'Solo.A2', 0));
  d.push(msg(out('1/254/1/0/24'), '30', 1));
  d.push(msg(out('1/255/1/0/38'), '3.9', 1));
  [520, 540, 610].forEach((v, i) => d.push(msg(out('1/1/1/0/37'), String(v), 60 + i * 1800)));
  d.push(msg(out('1/2/1/0/37'), '400', 60));

  // Nó 99: apresentação de atuadores e vazão.
  d.push(msg(out('99/255/3/0/11'), '99nodeReles', 0));
  d.push(msg(out('99/31/0/0/3'), 'Sol.CanteiroA', 0));
  d.push(msg(out('99/32/0/0/3'), 'Sol.CanteiroB', 0));
  d.push(msg(out('99/21/0/0/21'), 'Vazao.Irrig', 0));

  // Rega 1: Canteiro A de 600 s→900 s (300 s), desligada pelo comando. Vazão 6 L/min.
  d.push(msg(out('99/31/1/1/2'), '1', 600)); // ACK de transporte: não conta
  d.push(msg(out('99/31/1/0/2'), '1', 600));
  for (let s = 660; s <= 900; s += 60) d.push(msg(out('99/21/1/0/34'), '6.0', s));
  d.push(msg(out('99/31/1/0/2'), '0', 900));
  d.push(msg(out('99/21/1/0/34'), '0.0', 960));

  // Rega 2: Canteiro B 1200→1320, preemptado pelo A (eco 32→0 antes de 31→1).
  d.push(msg(out('99/32/1/0/2'), '1', 1200));
  d.push(msg(out('99/32/1/0/2'), '0', 1320));
  d.push(msg(out('99/31/1/0/2'), '1', 1321));
  // A segue até o failsafe do nó (600 s): eco 0 sozinho em 1921.
  d.push(msg(out('99/31/1/0/2'), '0', 1921));
  return d;
}

/** Último documento por tópico, como o Mongo devolve em latestByTopic. */
export function latestOf(docs: MsgDoc[]): MsgDoc[] {
  const m = new Map<string, MsgDoc>();
  for (const x of docs) {
    const prev = m.get(x.topic);
    if (!prev || x.receivedAt >= prev.receivedAt) m.set(x.topic, x);
  }
  return [...m.values()];
}
