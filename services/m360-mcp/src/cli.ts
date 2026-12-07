#!/usr/bin/env node
// Administração do cadastro: propriedades e credenciais.
//   node dist/cli.js seed-properties seeds/properties.json
//   node dist/cli.js add-principal --id helio --name "Helio" --role admin --properties "*"
//   node dist/cli.js list-principals
//   node dist/cli.js disable-principal --id helio
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { hashToken, newToken } from './auth.js';
import { loadConfig } from './config.js';
import type { Principal, PropertyDef, Role } from './registry.js';
import { MongoDataSource } from './store/mongo.js';
import { parsePropertyKey, propertyKey } from './topic.js';

const ROLES: Role[] = ['admin', 'operator', 'viewer'];

export function validateProperty(raw: unknown): PropertyDef {
  const p = raw as PropertyDef;
  const ref = parsePropertyKey(`${p.uf}/${p.car}`);
  if (!ref) throw new Error(`UF/CAR inválido: ${p.uf}/${p.car}`);
  if (p._id !== propertyKey(ref)) throw new Error(`_id deve ser "${propertyKey(ref)}", veio "${p._id}"`);
  if (!p.name) throw new Error(`${p._id}: name obrigatório`);
  if (p.controlledBy !== 'm360' && p.controlledBy !== 'nodered') throw new Error(`${p._id}: controlledBy inválido`);
  if (p.mode !== 'manual' && p.mode !== 'auto') throw new Error(`${p._id}: mode inválido`);
  for (const a of p.actuators ?? []) {
    if (!Number.isInteger(a.node) || !Number.isInteger(a.child)) throw new Error(`${p._id}: atuador sem node/child`);
    if (a.failsafeS !== null && !(a.failsafeS > 0)) throw new Error(`${p._id}: failsafeS inválido em ${a.node}/${a.child}`);
  }
  return { ...p, timezone: p.timezone ?? 'America/Sao_Paulo', actuators: p.actuators ?? [], flow: p.flow ?? [] };
}

async function main(): Promise<void> {
  const [cmd, ...rest] = process.argv.slice(2);
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      id: { type: 'string' },
      name: { type: 'string' },
      role: { type: 'string' },
      properties: { type: 'string' },
      telegram: { type: 'string' },
    },
  });
  const cfg = loadConfig();
  const ds = await MongoDataSource.connect({ uri: cfg.mongoUri, dbName: cfg.mongoDb, messagesCollection: cfg.messagesCollection });
  try {
    switch (cmd) {
      case 'seed-properties': {
        const file = positionals[0];
        if (!file) throw new Error('uso: seed-properties <arquivo.json>');
        const list = (JSON.parse(readFileSync(file, 'utf8')) as unknown[]).map(validateProperty);
        for (const p of list) {
          await ds.properties.replaceOne({ _id: p._id }, p, { upsert: true });
          console.log(`ok ${p._id} — ${p.name}`);
        }
        break;
      }
      case 'add-principal': {
        const role = values.role as Role;
        if (!values.id || !values.name || !ROLES.includes(role)) {
          throw new Error('uso: add-principal --id <id> --name <nome> --role admin|operator|viewer --properties "DF/0002,GO/0001" | "*"');
        }
        const properties = (values.properties ?? '').split(',').map((s) => s.trim()).filter(Boolean);
        for (const k of properties) if (k !== '*' && !parsePropertyKey(k)) throw new Error(`propriedade inválida: ${k}`);
        if (!properties.length) throw new Error('--properties é obrigatório');
        const token = newToken();
        const doc: Principal = {
          _id: values.id,
          name: values.name,
          role,
          properties,
          tokenHash: hashToken(token),
          createdAt: new Date(),
          ...(values.telegram ? { telegramChatId: values.telegram } : {}),
        };
        await ds.principals.replaceOne({ _id: doc._id }, doc, { upsert: true });
        console.log(`Principal ${doc._id} (${role}) gravado. Token, mostrado só agora:\n${token}`);
        break;
      }
      case 'list-principals': {
        for (const p of await ds.principals.find({}).toArray()) {
          console.log(`${p._id}\t${p.role}\t${p.properties.join(',')}\t${p.disabled ? 'DESATIVADO' : 'ativo'}\t${p.name}`);
        }
        break;
      }
      case 'disable-principal': {
        if (!values.id) throw new Error('uso: disable-principal --id <id>');
        const r = await ds.principals.updateOne({ _id: values.id }, { $set: { disabled: true } });
        console.log(r.matchedCount ? `desativado: ${values.id}` : `não encontrado: ${values.id}`);
        break;
      }
      default:
        throw new Error('comandos: seed-properties | add-principal | list-principals | disable-principal');
    }
  } finally {
    await ds.close();
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  main().catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
