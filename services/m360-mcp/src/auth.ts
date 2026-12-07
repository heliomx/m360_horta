import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { Principal, PropertyDef, Role } from './registry.js';

export type Action = 'read' | 'command' | 'admin';

export class ForbiddenError extends Error {
  readonly code = 'forbidden';
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Token novo, mostrado uma única vez ao criar o principal. */
export function newToken(): string {
  return `m360_${randomBytes(24).toString('base64url')}`;
}

export function sameHash(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'hex');
  const bb = Buffer.from(b, 'hex');
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb);
}

const ROLE_ACTIONS: Record<Role, ReadonlySet<Action>> = {
  admin: new Set<Action>(['read', 'command', 'admin']),
  operator: new Set<Action>(['read', 'command']),
  viewer: new Set<Action>(['read']),
};

export function canSeeProperty(p: Principal, key: string): boolean {
  return p.properties.includes('*') || p.properties.includes(key);
}

/**
 * Autorização feita no servidor, nunca delegada ao modelo de linguagem.
 * Lança ForbiddenError com motivo em português.
 */
export function authorize(p: Principal, action: Action, property?: PropertyDef): void {
  if (p.disabled) throw new ForbiddenError('Credencial desativada.');
  if (!ROLE_ACTIONS[p.role].has(action)) {
    throw new ForbiddenError(`O papel "${p.role}" não permite a ação "${action}".`);
  }
  if (property && !canSeeProperty(p, property._id)) {
    // Mesmo texto para "não existe" e "não é sua": não revela outras propriedades.
    throw new ForbiddenError(`Propriedade ${property._id} não encontrada ou fora do seu acesso.`);
  }
  if (property && action === 'command' && property.controlledBy !== 'm360') {
    throw new ForbiddenError(
      `A propriedade ${property._id} é automatizada pelo ${property.controlledBy}; o MCP só lê dados dela.`,
    );
  }
}

export function visibleProperties(p: Principal, all: PropertyDef[]): PropertyDef[] {
  return all.filter((prop) => canSeeProperty(p, prop._id));
}
