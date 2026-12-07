import { describe, expect, it } from 'vitest';
import { formatAge, formatLocal, resolveRange } from './time.js';

describe('time', () => {
  it('formata na hora de Brasília', () => {
    expect(formatLocal(new Date('2026-12-07T10:00:00Z'))).toBe('07/12/2026 07:00');
  });
  it('idade legível', () => {
    expect(formatAge(42)).toBe('42 s');
    expect(formatAge(3900)).toBe('1 h 5 min');
    expect(formatAge(3 * 86400 + 7200)).toBe('3 d 2 h');
  });
  it('resolve presets e valida intervalos', () => {
    const now = new Date('2026-12-07T12:00:00Z');
    expect(resolveRange({ period: '7d' }, now).from.toISOString()).toBe('2026-11-30T12:00:00.000Z');
    expect(() => resolveRange({ from: '2026-12-07T13:00:00Z' }, now)).toThrow(/anterior/);
    expect(() => resolveRange({ from: '2026-01-01T00:00:00Z' }, now)).toThrow(/90 dias/);
    expect(() => resolveRange({ from: 'ontem' }, now)).toThrow(/ISO/);
  });
});
