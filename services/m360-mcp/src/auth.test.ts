import { describe, expect, it } from 'vitest';
import { authorize, ForbiddenError, hashToken, newToken, visibleProperties } from './auth.js';
import { BENCH, ESTUFA, principal } from './test/fixtures.js';

describe('authorize', () => {
  it('viewer lê só as suas propriedades', () => {
    const p = principal();
    expect(() => authorize(p, 'read', BENCH)).not.toThrow();
    expect(() => authorize(p, 'read', ESTUFA)).toThrow(ForbiddenError);
    expect(() => authorize(p, 'command', BENCH)).toThrow(/não permite/);
  });
  it('a mensagem de negação não diferencia "não existe" de "não é sua"', () => {
    expect(() => authorize(principal(), 'read', ESTUFA)).toThrow('Propriedade DF/0001 não encontrada ou fora do seu acesso.');
  });
  it('admin com "*" vê tudo, mas não comanda propriedade do Node-RED', () => {
    const admin = principal({ role: 'admin', properties: ['*'] });
    expect(() => authorize(admin, 'read', ESTUFA)).not.toThrow();
    expect(() => authorize(admin, 'command', BENCH)).not.toThrow();
    expect(() => authorize(admin, 'command', ESTUFA)).toThrow(/nodered/);
  });
  it('credencial desativada não faz nada', () => {
    expect(() => authorize(principal({ disabled: true }), 'read', BENCH)).toThrow(/desativada/);
  });
  it('visibleProperties filtra pelo escopo', () => {
    expect(visibleProperties(principal(), [BENCH, ESTUFA]).map((p) => p._id)).toEqual(['DF/0002']);
  });
});

describe('tokens', () => {
  it('hash é estável e o token tem entropia suficiente', () => {
    const t = newToken();
    expect(t).toMatch(/^m360_[A-Za-z0-9_-]{32}$/);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toBe(hashToken(newToken()));
  });
});
