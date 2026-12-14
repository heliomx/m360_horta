// Harness comum dos testes do flows.json: extrai o `func` de cada no pelo id e
// o executa com node/context/flow/global simulados e timers falsos.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// NR_FLOWS aponta outro arquivo (p.ex. o flows.json do HEAD, para provar que o teste pega o defeito).
const FLOWS = JSON.parse(fs.readFileSync(process.env.NR_FLOWS || path.join(HERE, '..', 'flows.json'), 'utf-8'));
export const byId = Object.fromEntries(FLOWS.map((n) => [n.id, n]));

export function store(initial = {}) {
    const m = new Map(Object.entries(initial));
    return {
        get: (k) => m.get(k),
        set: (k, v) => (v === undefined ? m.delete(k) : m.set(k, v)),
    };
}

// Gateways 0001 (principal) e 0002 conhecidos; flow e context separados por no
// (no Node-RED o flow e por aba: os testes de uma aba compartilham o mesmo).
export function ambiente(envVars = {}) {
    let agora = 0;
    let timers = [];
    return {
        global: store({
            m360_gateways: {
                '0001': { car: '0001', prefix: 'm360/DF/0001' },
                '0002': { car: '0002', prefix: 'm360/DF/0002' },
            },
            m360_gw_principal: '0001',
            mys_nodes: {},
        }),
        flow: store(),
        contexts: {},
        envVars,
        setTimeout: (fn, ms) => { const t = { fn, at: agora + ms }; timers.push(t); return t; },
        clearTimeout: (t) => { timers = timers.filter((x) => x !== t); },
        avancar(ms) {
            agora += ms;
            timers.sort((a, b) => a.at - b.at);
            while (timers.length && timers[0].at <= agora) timers.shift().fn();
        },
    };
}

// Executa o no `id` com `msg`. Devolve { ret, sent, warns, errors }: o valor
// retornado, cada node.send() e o texto de cada node.warn()/node.error().
export function rodar(env, id, msg) {
    const def = byId[id];
    if (!def) throw new Error('no inexistente no flows.json: ' + id);
    const sent = [];
    const warns = [];
    const errors = [];
    const ctx = (env.contexts[id] ||= store());
    const node = { send: (x) => sent.push(x), warn: (t) => warns.push(String(t)),
        error: (t) => errors.push(String(t)), status() {}, log() {} };
    const fn = new Function('msg', 'node', 'context', 'flow', 'global', 'env', 'setTimeout', 'clearTimeout',
        def.func);
    const ret = fn(msg, node, ctx, env.flow, env.global, { get: (k) => env.envVars[k] },
        env.setTimeout, env.clearTimeout);
    return { ret, sent, warns, errors };
}

// Todas as mensagens que sairam pela porta `porta` (retorno + node.send).
export function saida(r, porta) {
    const out = [];
    const juntar = (arr) => {
        if (!Array.isArray(arr)) arr = porta === 0 ? [arr] : [];
        const v = arr[porta];
        if (v == null) return;
        (Array.isArray(v) ? v : [v]).forEach((m) => m && out.push(m));
    };
    r.sent.forEach(juntar);
    if (r.ret) juntar(r.ret);
    return out;
}

// Registra nos em mys_nodes: chave '<gwCar>:<nodeId>', vistos ha 60 s.
export function nos(env, mapa) {
    const agora = Date.now();
    const out = {};
    for (const [k, v] of Object.entries(mapa)) {
        const [gwCar, nodeId] = k.split(':');
        out[k] = { gwCar, nodeId: Number(nodeId), lastSeen: agora - 60000, childs: {}, values: {}, ...v };
    }
    env.global.set('mys_nodes', out);
}

export function executar(testes) {
    let falhas = 0;
    for (const [nome, fn] of testes) {
        try { fn(); console.log('ok   ' + nome); }
        catch (e) { falhas++; console.log('FALHA ' + nome + '\n      ' + e.message.split('\n').join('\n      ')); }
    }
    console.log(`\n${testes.length - falhas}/${testes.length} passaram`);
    process.exit(falhas ? 1 : 0);
}
