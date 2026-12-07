import type { PropertyStatus } from './status.js';
import type { IrrigationRun } from './irrigation.js';
import { parseNativeTopic } from '../topic.js';
import { V_STATUS, V_TEXT, valueTypeInfo } from '../mysensors.js';
import { formatAge, formatLocal, type Range } from './time.js';

export interface TopicStats {
  topic: string;
  count: number;
  min: number;
  max: number;
  avg: number;
  last: number;
  lastAt: Date;
}

export interface GatewayEventCount {
  event: string;
  count: number;
}

export interface ReportInput {
  status: PropertyStatus;
  timezone: string;
  range: Range;
  runs: IrrigationRun[];
  totalVolumeL: number | null;
  stats: TopicStats[];
  events: GatewayEventCount[];
  heartbeats: number;
}

export interface SensorSummary {
  node: number;
  child: number;
  label: string;
  quantity: string;
  unit: string | null;
  count: number;
  min: number;
  avg: number;
  max: number;
  last: number;
  lastLocal: string;
}

export interface Report {
  property: string;
  name: string;
  from: string;
  to: string;
  gatewayAvailabilityPct: number;
  irrigation: { runs: number; totalSeconds: number; volumeL: number | null; abnormal: number };
  sensors: SensorSummary[];
  events: GatewayEventCount[];
  offlineNodes: number[];
  markdown: string;
}

const r1 = (n: number): number => Math.round(n * 10) / 10;

/** Relatório do período em dados e em Markdown (PT-BR). Função pura. */
export function buildReport(input: ReportInput): Report {
  const { status, timezone: tz, range } = input;
  const periodS = (range.to.getTime() - range.from.getTime()) / 1000;
  // Heartbeat a cada 60 s (spec §2.2).
  const availability = Math.min(100, r1((input.heartbeats * 60 * 100) / Math.max(60, periodS)));

  const labelOf = (node: number, child: number): string =>
    status.nodes.find((n) => n.nodeId === node)?.children.find((c) => c.childId === child)?.label ??
    `Nó ${node} / child ${child}`;

  const sensors: SensorSummary[] = [];
  for (const s of input.stats) {
    const t = parseNativeTopic(s.topic);
    if (!t || t.type === V_STATUS || t.type === V_TEXT || t.childId >= 253) continue;
    const info = valueTypeInfo(t.type);
    sensors.push({
      node: t.nodeId,
      child: t.childId,
      label: labelOf(t.nodeId, t.childId),
      quantity: info.label,
      unit: info.unit,
      count: s.count,
      min: r1(s.min),
      avg: r1(s.avg),
      max: r1(s.max),
      last: r1(s.last),
      lastLocal: formatLocal(s.lastAt, tz),
    });
  }
  sensors.sort((a, b) => a.node - b.node || a.child - b.child);

  const done = input.runs.filter((r) => r.durationS !== null);
  const totalSeconds = done.reduce((acc, r) => acc + (r.durationS ?? 0), 0);
  const abnormal = input.runs.filter((r) => r.endReason === 'failsafe_provavel' || r.endReason === 'sem_eco_de_desligamento');
  const offlineNodes = status.nodes.filter((n) => n.status === 'sem_contato').map((n) => n.nodeId);

  const md: string[] = [];
  md.push(`# Relatório — ${status.name} (${status.property})`);
  md.push(`Período: ${formatLocal(range.from, tz)} a ${formatLocal(range.to, tz)}`);
  md.push('');
  md.push('## Resumo');
  md.push(
    `- Gateway: ${status.gateway.online ? 'online' : `sem contato há ${status.gateway.age ?? '?'}`}; disponibilidade estimada no período ${availability}% (pelos heartbeats).`,
  );
  md.push(
    `- Regas: ${input.runs.length}, somando ${formatAge(totalSeconds)}` +
      (input.totalVolumeL !== null ? `; água medida no período ${input.totalVolumeL} L (estimativa pelo hidrômetro).` : '.'),
  );
  if (abnormal.length) md.push(`- Atenção: ${abnormal.length} rega(s) terminaram pelo failsafe ou sem eco de desligamento.`);
  md.push(`- Nós sem contato agora: ${offlineNodes.length ? offlineNodes.join(', ') : 'nenhum'}.`);
  const evMap = new Map(input.events.map((e) => [e.event, e.count]));
  const evKeys = ['node_lost', 'node_reconnected', 'command_rejected', 'command_send_failed', 'factory_reset'];
  const evLine = evKeys.filter((k) => evMap.get(k)).map((k) => `${k} ${evMap.get(k)}`);
  md.push(`- Eventos do gateway: ${evLine.length ? evLine.join(', ') : 'nenhum relevante'}.`);

  md.push('');
  md.push('## Regas');
  if (!input.runs.length) md.push('Nenhuma rega registrada no período.');
  else {
    md.push('| Início | Atuador | Duração | Fim | Volume |');
    md.push('| --- | --- | --- | --- | --- |');
    for (const r of input.runs) {
      md.push(
        `| ${r.startedLocal} | ${r.label} (${r.node}/${r.child}) | ${r.durationS === null ? '—' : formatAge(r.durationS)} | ${r.endReason} | ${r.volumeL === null ? '—' : `${r.volumeL} L`} |`,
      );
    }
  }

  md.push('');
  md.push('## Sensores');
  if (!sensors.length) md.push('Nenhuma leitura numérica no período.');
  else {
    md.push('| Nó/child | Sensor | Grandeza | Mín | Média | Máx | Última | Leituras |');
    md.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const s of sensors) {
      const u = s.unit ? ` ${s.unit}` : '';
      md.push(
        `| ${s.node}/${s.child} | ${s.label} | ${s.quantity} | ${s.min}${u} | ${s.avg}${u} | ${s.max}${u} | ${s.last}${u} (${s.lastLocal}) | ${s.count} |`,
      );
    }
  }

  md.push('');
  md.push('## Nós');
  for (const n of status.nodes) {
    const bat = n.batteryV !== null ? `, bateria ${n.batteryV} V` : '';
    md.push(
      `- Nó ${n.nodeId}${n.sketch ? ` (${n.sketch}${n.version ? ` v${n.version}` : ''})` : ''}: ${n.status === 'online' ? 'online' : 'SEM CONTATO'}, último contato ${n.lastSeenLocal ?? '—'}${bat}.`,
    );
  }
  if (status.notes.length) {
    md.push('');
    md.push('## Observações');
    for (const note of status.notes) md.push(`- ${note}`);
  }

  return {
    property: status.property,
    name: status.name,
    from: range.from.toISOString(),
    to: range.to.toISOString(),
    gatewayAvailabilityPct: availability,
    irrigation: { runs: input.runs.length, totalSeconds, volumeL: input.totalVolumeL, abnormal: abnormal.length },
    sensors,
    events: input.events,
    offlineNodes,
    markdown: md.join('\n'),
  };
}
