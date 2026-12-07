import { describe, expect, it } from 'vitest';
import { nativeOutRegex, parseNativeTopic, parsePropertyKey, prefixRegex } from './topic.js';

describe('parsePropertyKey', () => {
  it('normaliza UF e aceita prefixo m360/', () => {
    expect(parsePropertyKey('df/0002')).toEqual({ uf: 'DF', car: '0002' });
    expect(parsePropertyKey('m360/GO/12345')).toEqual({ uf: 'GO', car: '12345' });
  });
  it('rejeita formatos que permitiriam injetar regex ou tópico', () => {
    for (const bad of ['DF', 'DF/0002/out', 'DF/.*', 'DFX/1', 'DF/#', 'DF/+']) expect(parsePropertyKey(bad)).toBeNull();
  });
});

describe('parseNativeTopic', () => {
  it('decodifica os 9 segmentos', () => {
    expect(parseNativeTopic('m360/DF/0002/out/99/31/1/0/2')).toEqual({
      uf: 'DF', car: '0002', direction: 'out', nodeId: 99, childId: 31, command: 1, ack: 0, type: 2,
    });
  });
  it('ignora heartbeat, eventos e segmentos não numéricos', () => {
    expect(parseNativeTopic('m360/DF/0002/out')).toBeNull();
    expect(parseNativeTopic('m360/DF/0002/out/events')).toBeNull();
    expect(parseNativeTopic('m360/DF/0002/out/99/xx/1/0/2')).toBeNull();
  });
});

describe('regex de tópico', () => {
  it('filtra por nó, child e tipo sem casar outra propriedade', () => {
    const re = nativeOutRegex({ uf: 'DF', car: '0002' }, { nodeId: 99, type: 2 });
    expect(re.test('m360/DF/0002/out/99/31/1/0/2')).toBe(true);
    expect(re.test('m360/DF/00020/out/99/31/1/0/2')).toBe(false);
    expect(re.test('m360/DF/0002/out/1/31/1/0/2')).toBe(false);
    expect(prefixRegex({ uf: 'DF', car: '0002' }, '/out').test('m360/DF/0002/out/events')).toBe(true);
  });
});
