// Horários: persistidos em UTC, exibidos no fuso da propriedade (padrão America/Sao_Paulo).
// O relógio do gateway é uptime e nunca é usado como hora (spec §2.4).

export const DEFAULT_TZ = 'America/Sao_Paulo';

export function formatLocal(d: Date, tz = DEFAULT_TZ): string {
  const f = new Intl.DateTimeFormat('pt-BR', {
    timeZone: tz,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return f.format(d).replace(',', '');
}

/** "3 min", "2 h 5 min", "4 d 3 h". */
export function formatAge(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} d ${h % 24} h` : `${d} d`;
}

export const PERIOD_PRESETS = ['1h', '6h', '24h', '7d', '30d', '90d'] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number];

const PRESET_SECONDS: Record<PeriodPreset, number> = {
  '1h': 3600,
  '6h': 6 * 3600,
  '24h': 86400,
  '7d': 7 * 86400,
  '30d': 30 * 86400,
  '90d': 90 * 86400,
};

export const MAX_RANGE_S = 90 * 86400;

export interface Range {
  from: Date;
  to: Date;
}

/** Resolve período: preset relativo a `now`, ou from/to ISO. Lança erro com motivo. */
export function resolveRange(
  input: { period?: PeriodPreset; from?: string; to?: string },
  now: Date,
  fallback: PeriodPreset = '24h',
): Range {
  if (input.from || input.to) {
    const to = input.to ? new Date(input.to) : now;
    const from = input.from ? new Date(input.from) : new Date(to.getTime() - PRESET_SECONDS[fallback] * 1000);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new Error('Data inválida: use ISO 8601.');
    if (from >= to) throw new Error('"from" precisa ser anterior a "to".');
    if ((to.getTime() - from.getTime()) / 1000 > MAX_RANGE_S) throw new Error('Período máximo: 90 dias.');
    return { from, to };
  }
  const s = PRESET_SECONDS[input.period ?? fallback];
  return { from: new Date(now.getTime() - s * 1000), to: now };
}
