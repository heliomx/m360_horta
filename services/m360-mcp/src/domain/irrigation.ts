import type { MsgDoc } from './messages.js';
import type { ActuatorDef, FlowDef, PropertyDef } from '../registry.js';
import { parseNativeTopic } from '../topic.js';
import { C_SET, V_FLOW, V_STATUS, toNumber } from '../mysensors.js';
import { formatLocal } from './time.js';

/** Lacuna maior que isso entre leituras de vazão não é extrapolada (RF-VOL-01). */
export const FLOW_MAX_DT_S = 300;
/** Janela para atribuir um OFF a preempção do MUX (o nó ecoa o OFF antes do ON do outro canal). */
const PREEMPT_WINDOW_MS = 3000;

export type EndReason =
  | 'desligado'
  | 'preemptado'
  | 'failsafe_provavel'
  | 'em_andamento'
  | 'sem_eco_de_desligamento';

export interface IrrigationRun {
  node: number;
  child: number;
  label: string;
  startedAt: string;
  startedLocal: string;
  endedAt: string | null;
  endedLocal: string | null;
  durationS: number | null;
  endReason: EndReason;
  /** Estimativa pela integração da vazão; null sem hidrômetro cadastrado. */
  volumeL: number | null;
}

export interface FlowSample {
  at: Date;
  lpm: number;
}

interface Echo {
  node: number;
  child: number;
  on: boolean;
  at: Date;
}

/** Ecos de aplicação de V_STATUS (ack=0), em ordem cronológica. ACK de transporte é descartado. */
export function extractEchoes(docs: MsgDoc[]): Echo[] {
  const out: Echo[] = [];
  for (const d of docs) {
    const t = parseNativeTopic(d.topic);
    if (!t || t.direction !== 'out' || t.ack !== 0 || t.command !== C_SET || t.type !== V_STATUS) continue;
    if (d.payloadRaw !== '0' && d.payloadRaw !== '1') continue;
    out.push({ node: t.nodeId, child: t.childId, on: d.payloadRaw === '1', at: d.receivedAt });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

export function extractFlow(docs: MsgDoc[], flow: FlowDef): FlowSample[] {
  const out: FlowSample[] = [];
  for (const d of docs) {
    const t = parseNativeTopic(d.topic);
    if (!t || t.ack !== 0 || t.command !== C_SET || t.type !== V_FLOW) continue;
    if (t.nodeId !== flow.node || t.childId !== flow.child) continue;
    const v = toNumber(d.payloadRaw);
    if (v === null || v < 0) continue;
    out.push({ at: d.receivedAt, lpm: v });
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * Litros na janela [from, to]. Cada leitura é a vazão média desde a anterior
 * (o nó consome o contador de pulsos a cada leitura), então o segmento
 * (t[i-1], t[i]] vale q[i]; segmentos acima de FLOW_MAX_DT_S são cortados.
 *
 * Sem leitura anterior recente (o nó não reenvia vazão 0 parada), o início do
 * fluxo é desconhecido: `onsets` (horários de eco de abertura de válvula)
 * limitam o segmento à abertura mais recente, para não contar água de antes.
 */
export function integrateVolume(samples: FlowSample[], from: Date, to: Date, onsets: Date[] = []): number {
  const cap = FLOW_MAX_DT_S * 1000;
  const opens = onsets.map((d) => d.getTime()).sort((a, b) => a - b);
  let litres = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const t = s.at.getTime();
    const prev = i > 0 ? samples[i - 1]!.at.getTime() : null;
    let segStart: number;
    if (prev !== null && t - prev <= cap) segStart = prev;
    else {
      segStart = t - cap;
      const lastOpen = opens.filter((o) => o <= t).at(-1);
      if (lastOpen !== undefined && lastOpen > segStart) segStart = lastOpen;
    }
    const a = Math.max(segStart, from.getTime());
    const b = Math.min(t, to.getTime());
    if (b > a) litres += (s.lpm / 60) * ((b - a) / 1000);
  }
  return Math.round(litres * 10) / 10;
}

function flowFor(prop: PropertyDef, a: { node: number }): FlowDef | undefined {
  return prop.flow.find((f) => f.node === a.node) ?? prop.flow[0];
}

/** Reconstrói as regas a partir dos ecos do nó. Função pura. */
export function buildIrrigationRuns(
  prop: PropertyDef,
  echoes: Echo[],
  flowByKey: Map<string, FlowSample[]>,
  now: Date,
): IrrigationRun[] {
  const defs = new Map<string, ActuatorDef>(prop.actuators.map((a) => [`${a.node}:${a.child}`, a]));
  const open = new Map<string, Date>();
  const runs: IrrigationRun[] = [];

  const close = (key: string, start: Date, end: Date | null, reason: EndReason): void => {
    const def = defs.get(key);
    const [node, child] = key.split(':').map(Number) as [number, number];
    const flow = flowFor(prop, { node });
    const samples = flow ? flowByKey.get(`${flow.node}:${flow.child}`) : undefined;
    runs.push({
      node,
      child,
      label: def?.label ?? `Atuador ${node}/${child}`,
      startedAt: start.toISOString(),
      startedLocal: formatLocal(start, prop.timezone),
      endedAt: end ? end.toISOString() : null,
      endedLocal: end ? formatLocal(end, prop.timezone) : null,
      durationS: end ? Math.round((end.getTime() - start.getTime()) / 1000) : null,
      endReason: reason,
      volumeL: samples ? integrateVolume(samples, start, end ?? now) : null,
    });
  };

  echoes.forEach((e, i) => {
    const key = `${e.node}:${e.child}`;
    // Só válvulas e bombas cadastradas contam como rega; atuador desconhecido entra como "outro".
    const def = defs.get(key);
    if (def && def.kind !== 'solenoid' && def.kind !== 'pump') return;
    if (e.on) {
      if (!open.has(key)) open.set(key, e.at);
      return;
    }
    const start = open.get(key);
    if (!start) return;
    open.delete(key);
    const dur = (e.at.getTime() - start.getTime()) / 1000;
    let reason: EndReason = 'desligado';
    if (def?.muxGroup) {
      const next = echoes
        .slice(i + 1)
        .find((x) => x.on && x.at.getTime() - e.at.getTime() <= PREEMPT_WINDOW_MS);
      if (next && defs.get(`${next.node}:${next.child}`)?.muxGroup === def.muxGroup) reason = 'preemptado';
    }
    if (reason === 'desligado' && def?.failsafeS && dur >= def.failsafeS - 5) reason = 'failsafe_provavel';
    close(key, start, e.at, reason);
  });

  for (const [key, start] of open) {
    const def = defs.get(key);
    const ageS = (now.getTime() - start.getTime()) / 1000;
    const reason: EndReason = def?.failsafeS && ageS > def.failsafeS + 60 ? 'sem_eco_de_desligamento' : 'em_andamento';
    close(key, start, null, reason);
  }
  return runs.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}
