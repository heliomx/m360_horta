// Tópicos M360: m360/{UF}/{CAR}/{stream}/...
// Contrato nativo do gateway (M360_NATIVE_MQTT=1):
//   m360/{UF}/{CAR}/out/{node}/{child}/{cmd}/{ack}/{type}   payload = valor bruto
// Heartbeat e envelope JSON: m360/{UF}/{CAR}/out
// Eventos: m360/{UF}/{CAR}/out/events · Métricas: m360/{UF}/{CAR}/gateway/status

export interface PropertyRef {
  uf: string;
  car: string;
}

const UF_RE = /^[A-Z]{2}$/;
const CAR_RE = /^[0-9A-Za-z]{1,16}$/;

/** Chave canônica de uma propriedade: "UF/CAR", p.ex. "DF/0002". */
export function propertyKey(p: PropertyRef): string {
  return `${p.uf}/${p.car}`;
}

/** Aceita "DF/0002", "df/0002" ou "m360/DF/0002". Devolve null se inválida. */
export function parsePropertyKey(input: string): PropertyRef | null {
  const parts = input.trim().replace(/^m360\//, '').split('/');
  if (parts.length !== 2) return null;
  const uf = parts[0]!.toUpperCase();
  const car = parts[1]!;
  if (!UF_RE.test(uf) || !CAR_RE.test(car)) return null;
  return { uf, car };
}

export function topicPrefix(p: PropertyRef): string {
  return `m360/${p.uf}/${p.car}`;
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface NativeTopic extends PropertyRef {
  direction: 'out' | 'in';
  nodeId: number;
  childId: number;
  command: number;
  ack: number;
  type: number;
}

/** Decodifica um tópico nativo de 9 segmentos. Qualquer outro formato → null. */
export function parseNativeTopic(topic: string): NativeTopic | null {
  const s = topic.split('/');
  if (s.length !== 9 || s[0] !== 'm360') return null;
  const direction = s[3];
  if (direction !== 'out' && direction !== 'in') return null;
  const nums = s.slice(4).map((v) => (/^\d{1,3}$/.test(v) ? Number(v) : NaN));
  if (nums.some((n) => !Number.isInteger(n))) return null;
  const [nodeId, childId, command, ack, type] = nums as [number, number, number, number, number];
  return { uf: s[1]!, car: s[2]!, direction, nodeId, childId, command, ack, type };
}

/** Regex ancorada para tópicos nativos de saída de uma propriedade, com filtros opcionais. */
export function nativeOutRegex(
  p: PropertyRef,
  f: { nodeId?: number; childId?: number; command?: number; ack?: number; type?: number } = {},
): RegExp {
  const seg = (v: number | undefined): string => (v === undefined ? '\\d+' : String(v));
  return new RegExp(
    `^${escapeRegex(topicPrefix(p))}/out/${seg(f.nodeId)}/${seg(f.childId)}/${seg(f.command)}/${seg(f.ack)}/${seg(f.type)}$`,
  );
}

/** Regex de prefixo (usa o índice {topic, receivedAt} do mqtt-logger). */
export function prefixRegex(p: PropertyRef, rest = ''): RegExp {
  return new RegExp(`^${escapeRegex(topicPrefix(p) + rest)}`);
}
