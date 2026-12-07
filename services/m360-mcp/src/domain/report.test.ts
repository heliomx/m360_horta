import { describe, expect, it } from 'vitest';
import { buildReport } from './report.js';
import { buildPropertyStatus } from './status.js';
import { buildIrrigationRuns, extractEchoes, extractFlow } from './irrigation.js';
import { at, BENCH, benchMorning, latestOf } from '../test/fixtures.js';

describe('buildReport', () => {
  it('resume disponibilidade, regas, sensores e eventos', () => {
    const docs = benchMorning();
    const now = at(3630);
    const flow = new Map([['99:21', extractFlow(docs, { node: 99, child: 21 })]]);
    const r = buildReport({
      status: buildPropertyStatus(BENCH, latestOf(docs), now),
      timezone: BENCH.timezone,
      range: { from: at(0), to: at(3600) },
      runs: buildIrrigationRuns(BENCH, extractEchoes(docs), flow, now),
      totalVolumeL: 30,
      stats: [
        { topic: 'm360/DF/0002/out/1/1/1/0/37', count: 3, min: 520, max: 610, avg: 556.67, last: 610, lastAt: at(3660) },
        { topic: 'm360/DF/0002/out/99/31/1/0/2', count: 4, min: 0, max: 1, avg: 0.5, last: 0, lastAt: at(1921) },
      ],
      events: [{ event: 'node_lost', count: 1 }, { event: 'node_reconnected', count: 1 }],
      heartbeats: 60,
    });
    expect(r.gatewayAvailabilityPct).toBe(100);
    expect(r.irrigation).toEqual({ runs: 3, totalSeconds: 1020, volumeL: 30, abnormal: 1 });
    expect(r.sensors).toHaveLength(1); // V_STATUS fica fora das estatísticas
    expect(r.sensors[0]).toMatchObject({ label: 'Solo.A1', min: 520, avg: 556.7, max: 610, unit: 'ADC' });
    expect(r.markdown).toContain('# Relatório — Bancada LoRa (DF/0002)');
    expect(r.markdown).toContain('Período: 07/12/2026 09:00 a 07/12/2026 10:00');
    expect(r.markdown).toContain('node_lost 1');
    expect(r.markdown).toContain('| 07/12/2026 09:10 | Sol.CanteiroA (99/31) | 5 min | desligado | 30 L |');
  });
});
