import { describe, expect, it } from 'vitest';
import { buildIrrigationRuns, extractEchoes, extractFlow, integrateVolume } from './irrigation.js';
import { at, BENCH, benchMorning } from '../test/fixtures.js';

describe('integrateVolume', () => {
  it('integra L/min por segmento e não extrapola lacunas', () => {
    const s = [
      { at: at(60), lpm: 6 },
      { at: at(120), lpm: 6 },
      { at: at(1120), lpm: 6 }, // lacuna de 1000 s: só os últimos 300 s contam
    ];
    // 60 s (primeiro, limitado à janela) + 60 s + 300 s, a 0,1 L/s
    expect(integrateVolume(s, at(0), at(2000))).toBe(42);
    expect(integrateVolume(s, at(90), at(120))).toBe(3);
  });
  it('sem leitura anterior, não conta água de antes da abertura da válvula', () => {
    const s = [{ at: at(660), lpm: 6 }];
    expect(integrateVolume(s, at(0), at(1000))).toBe(30);
    expect(integrateVolume(s, at(0), at(1000), [at(600)])).toBe(6);
  });
});

describe('buildIrrigationRuns', () => {
  const docs = benchMorning();
  const flow = new Map([['99:21', extractFlow(docs, { node: 99, child: 21 })]]);
  const runs = buildIrrigationRuns(BENCH, extractEchoes(docs), flow, at(4000));

  it('reconstrói três regas e classifica o fim de cada uma', () => {
    expect(runs.map((r) => [r.child, r.durationS, r.endReason])).toEqual([
      [31, 300, 'desligado'],
      [32, 120, 'preemptado'],
      [31, 600, 'failsafe_provavel'],
    ]);
  });

  it('atribui volume pela vazão durante a rega', () => {
    expect(runs[0]!.volumeL).toBe(30); // 6 L/min × 5 min
    expect(runs[1]!.volumeL).toBe(0);
  });

  it('rega sem eco de desligamento além do failsafe é sinalizada', () => {
    const open = buildIrrigationRuns(
      BENCH,
      [{ node: 99, child: 32, on: true, at: at(0) }],
      new Map(),
      at(700),
    );
    expect(open[0]!.endReason).toBe('sem_eco_de_desligamento');
    expect(buildIrrigationRuns(BENCH, [{ node: 99, child: 32, on: true, at: at(0) }], new Map(), at(100))[0]!.endReason).toBe(
      'em_andamento',
    );
  });

  it('peristálticas não contam como rega', () => {
    const r = buildIrrigationRuns(
      BENCH,
      [
        { node: 99, child: 34, on: true, at: at(0) },
        { node: 99, child: 34, on: false, at: at(30) },
      ],
      new Map(),
      at(100),
    );
    expect(r).toHaveLength(0);
  });
});
