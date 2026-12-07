import { describe, expect, it } from 'vitest';
import { buildPropertyStatus } from './status.js';
import { at, BENCH, benchMorning, latestOf, msg } from '../test/fixtures.js';

describe('buildPropertyStatus', () => {
  const now = at(3600 + 30);
  const st = buildPropertyStatus(BENCH, latestOf(benchMorning()), now);

  it('gateway online pelo heartbeat, com dados do último', () => {
    expect(st.gateway.online).toBe(true);
    expect(st.gateway.uptimeS).toBe(4600);
    expect(st.gateway.wifiRssi).toBe(-61);
  });

  it('nós com rótulos apresentados, bateria, intervalo e status', () => {
    const n1 = st.nodes.find((n) => n.nodeId === 1)!;
    expect(n1.sketch).toBe('lpNode');
    expect(n1.batteryV).toBe(3.9);
    expect(n1.intervalMin).toBe(30);
    expect(n1.timeoutS).toBe(18000);
    expect(n1.status).toBe('online');
    const c1 = n1.children.find((c) => c.childId === 1)!;
    expect(c1.label).toBe('Solo.A1');
    expect(c1.value).toBe('610');
    expect(c1.display).toBe('610 ADC');
  });

  it('estado dos atuadores vem do eco de aplicação, não do ACK de transporte', () => {
    const a = st.actuators.find((x) => x.child === 31)!;
    expect(a.state).toBe('desligado');
    expect(st.actuators.find((x) => x.child === 38)!.state).toBe('desconhecido');
  });

  it('gateway sem heartbeat há mais de 120 s marca os estados como antigos', () => {
    const late = buildPropertyStatus(BENCH, latestOf(benchMorning()), at(3600 + 300));
    expect(late.gateway.online).toBe(false);
    expect(late.actuators.every((a) => a.stale)).toBe(true);
    expect(late.notes.join(' ')).toMatch(/sem contato/);
  });

  it('avisa atuador ligado além do failsafe e descobre atuador não cadastrado', () => {
    const docs = [...benchMorning(), msg('m360/DF/0002/out/99/33/1/0/2', '1', 3000)];
    const s = buildPropertyStatus(BENCH, latestOf(docs), at(3000 + 700));
    const c33 = s.actuators.find((x) => x.child === 33)!;
    expect(c33.registered).toBe(false);
    expect(c33.state).toBe('ligado');
    expect(s.notes.join(' ')).not.toMatch(/33\) consta ligado/); // sem failsafe cadastrado, sem alerta
    const docs2 = [...benchMorning(), msg('m360/DF/0002/out/99/32/1/0/2', '1', 3000)];
    const s2 = buildPropertyStatus(BENCH, latestOf(docs2), at(3000 + 700));
    expect(s2.notes.join(' ')).toMatch(/Sol\.CanteiroB \(99\/32\) consta ligado/);
  });

  it('ignora mensagens de outra propriedade', () => {
    const docs = [msg('m360/DF/0001/out/99/31/1/0/2', '1', 10)];
    expect(buildPropertyStatus(BENCH, docs, at(20)).nodes).toHaveLength(0);
  });
});
