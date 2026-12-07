// Dicionário MySensors v2 (subconjunto usado pelo M360), rótulos em PT-BR.
// Espelha mqtt-logger/src/mysensors/dictionaries.ts; unidades conforme inventario.md §9.

export const C_PRESENTATION = 0;
export const C_SET = 1;
export const C_REQ = 2;
export const C_INTERNAL = 3;

export const V_STATUS = 2;
export const V_TEXT = 47;
export const V_FLOW = 34;
export const V_VOLTAGE = 38;
export const V_VAR1 = 24;

export const I_BATTERY_LEVEL = 0;
export const I_SKETCH_NAME = 11;
export const I_SKETCH_VERSION = 12;

export const CHILD_DEBUG = 253;
export const CHILD_INTERVAL = 254;
export const CHILD_NODE = 255;

interface TypeInfo {
  label: string;
  unit: string | null;
}

const VALUE_TYPES: Record<number, TypeInfo> = {
  0: { label: 'Temperatura', unit: '°C' },
  1: { label: 'Umidade', unit: '%' },
  2: { label: 'Estado', unit: null },
  3: { label: 'Percentual', unit: '%' },
  4: { label: 'Pressão', unit: 'hPa' },
  6: { label: 'Chuva', unit: 'mm' },
  16: { label: 'Disparado', unit: null },
  23: { label: 'Nível de luz', unit: '%' },
  24: { label: 'Intervalo', unit: 'min' },
  34: { label: 'Vazão', unit: 'L/min' },
  35: { label: 'Volume', unit: 'L' },
  37: { label: 'Nível (solo: ADC 0–1023, alto = seco)', unit: 'ADC' },
  38: { label: 'Tensão', unit: 'V' },
  39: { label: 'Corrente', unit: 'A' },
  47: { label: 'Texto', unit: null },
  48: { label: 'Customizado', unit: null },
  51: { label: 'pH', unit: 'pH' },
  53: { label: 'Condutividade elétrica', unit: 'µS/cm' },
};

const SENSOR_TYPES: Record<number, string> = {
  3: 'S_BINARY',
  6: 'S_TEMP',
  7: 'S_HUM',
  17: 'S_ARDUINO_NODE',
  18: 'S_ARDUINO_REPEATER_NODE',
  21: 'S_WATER',
  23: 'S_CUSTOM',
  30: 'S_MULTIMETER',
  31: 'S_SPRINKLER',
  35: 'S_MOISTURE',
  36: 'S_INFO',
};

/** Tipos de apresentação que indicam atuador (RF-CMD-03 da spec). */
export const ACTUATOR_PRESENTATIONS = new Set([3, 31]);

export function valueTypeInfo(type: number): TypeInfo {
  return VALUE_TYPES[type] ?? { label: `Tipo ${type}`, unit: null };
}

export function sensorTypeName(type: number): string {
  return SENSOR_TYPES[type] ?? `S_${type}`;
}

/** Valor legível: V_STATUS → LIGADO/DESLIGADO; numérico com unidade. */
export function formatValue(type: number, raw: string): string {
  if (type === V_STATUS) return raw === '1' ? 'LIGADO' : raw === '0' ? 'DESLIGADO' : `inválido (${raw})`;
  const info = valueTypeInfo(type);
  return info.unit ? `${raw} ${info.unit}` : raw;
}

export function toNumber(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined || raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
