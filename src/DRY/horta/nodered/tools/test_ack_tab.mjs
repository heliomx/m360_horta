// Testes das funcoes da aba "M360 Horta - ACK Handling" do flows.json.
// Extrai o `func` de cada no pelo id e o executa com node/context/flow/global
// simulados e timers falsos. Sem dependencias: `node src/DRY/horta/nodered/tools/test_ack_tab.mjs`.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FLOWS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'flows.json'), 'utf-8'));
const byId = Object.fromEntries(FLOWS.map((n) => [n.id, n]));

const ID = {
    sync: '9bc7d791f76c952b',
    decoder: '366173c3e2f11418',
    mapeia: 'b8bdcce7c88584e1',
};

// ------------------------------------------------------------------ simulacao
function store(initial = {}) {
    const m = new Map(Object.entries(initial));
    return {
        get: (k) => m.get(k),
        set: (k, v) => (v === undefined ? m.delete(k) : m.set(k, v)),
    };
}

function ambiente() {
    let agora = 0;
    let timers = [];
    const env = {
        global: store({
            m360_gateways: {
                '0001': { car: '0001', prefix: 'm360/DF/0001' },
                '0002': { car: '0002', prefix: 'm360/DF/0002' },
            },
            mys_nodes: {},
        }),
        flow: store(),
        contexts: {},
        setTimeout: (fn, ms) => { const t = { fn, at: agora + ms }; timers.push(t); return t; },
        clearTimeout: (t) => { timers = timers.filter((x) => x !== t); },
        avancar(ms) {
            agora += ms;
            timers.sort((a, b) => a.at - b.at);
            while (timers.length && timers[0].at <= agora) timers.shift().fn();
        },
    };
    return env;
}

// Executa o no `id` com `msg`. Devolve { ret, sent }: o valor retornado e cada node.send().
function rodar(env, id, msg) {
    const def = byId[id];
    const sent = [];
    const ctx = (env.contexts[id] ||= store());
    const node = { send: (x) => sent.push(x), warn() {}, error() {}, status() {}, log() {} };
    const fn = new Function('msg', 'node', 'context', 'flow', 'global', 'env', 'setTimeout', 'clearTimeout',
        def.func);
    const ret = fn(msg, node, ctx, env.flow, env.global, { get: () => undefined }, env.setTimeout, env.clearTimeout);
    return { ret, sent };
}

// Todas as mensagens que sairam pela porta `porta` (retorno + node.send).
function saida(r, porta) {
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

function nos(env, mapa) {
    const agora = Date.now();
    const out = {};
    for (const [k, v] of Object.entries(mapa)) {
        const [gwCar, nodeId] = k.split(':');
        out[k] = { gwCar, nodeId: Number(nodeId), lastSeen: agora - 60000, childs: {}, values: {}, ...v };
    }
    env.global.set('mys_nodes', out);
}

const eco = (o) => ({ payload: { direction: 'sensor', gwCar: '0001', gwPrefix: 'm360/DF/0001',
    nodeId: 99, sensorId: 31, command: 1, ack: 0, type: 2, payload: '1', ...o } });
const cmd = (o) => ({ payload: { gwCar: '0001', nodeId: 99, sensorId: 31, command: 1, type: 2, payload: '1', ...o } });
const sucesso = (r) => saida(r, 1).filter((m) => m.status === 'success');

const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);

// ------------------------------------------------------------------ testes
teste('confirmacao: so o eco de aplicacao do mesmo gateway, ack 0, type 2 e mesmo payload', () => {
    const env = ambiente();
    nos(env, { '0001:99': { sketchName: 'Reles [ON]' } });
    const r = rodar(env, ID.sync, cmd());
    assert.deepEqual(saida(r, 0).map((m) => m.topic), ['m360/DF/0001/in/99/31/1/0/2']);

    for (const errado of [
        { direction: 'transport_ack', ack: 1 },
        { type: 0 },
        { payload: '0' },
        { gwCar: '0002', gwPrefix: 'm360/DF/0002' },
    ]) {
        assert.equal(sucesso(rodar(env, ID.sync, eco(errado))).length, 0, JSON.stringify(errado));
    }
    assert.equal(sucesso(rodar(env, ID.sync, eco({}))).length, 1);
});

teste('No [ON] com cycleMs alto nao vai para a Caixa Postal', () => {
    const env = ambiente();
    nos(env, { '0001:99': { sketchName: 'Reles [ON]', cycleMs: 60000, lastSeen: Date.now() - 30000 } });
    const r = rodar(env, ID.sync, cmd());
    assert.equal(saida(r, 1).filter((m) => m.status === 'mailbox_enqueued').length, 0);
    assert.equal(saida(r, 0).length, 1);
    assert.equal(env.global.get('m360_mailbox'), undefined);
});

teste('Nos 1 e 2 [ON] nao sao tratados como LP', () => {
    const env = ambiente();
    nos(env, { '0001:1': { sketchName: 'Solo [ON]' } });
    const r = rodar(env, ID.sync, cmd({ nodeId: 1, sensorId: 254, type: 24, payload: '5' }));
    assert.equal(saida(r, 0).length, 1);
});

teste('Decodificador: direction, gwCar e gwPrefix; telemetria nao volta como comando', () => {
    const env = ambiente();
    const d1 = rodar(env, ID.decoder, { topic: 'm360/DF/0001/out/99/31/1/0/2', payload: '1' }).ret;
    assert.equal(d1.payload.direction, 'sensor');
    assert.equal(d1.payload.gwCar, '0001');
    assert.equal(d1.payload.gwPrefix, 'm360/DF/0001');
    const d2 = rodar(env, ID.decoder, { topic: 'm360/DF/0001/out/99/31/1/1/2', payload: '1' }).ret;
    assert.equal(d2.payload.direction, 'transport_ack');

    nos(env, { '0001:99': { sketchName: 'Reles [ON]' } });
    assert.equal(saida(rodar(env, ID.sync, d1), 0).length, 0);
});

teste('Caixa Postal: fila por no, mesmo child substitui com aviso', () => {
    const env = ambiente();
    nos(env, { '0001:4': { sketchName: 'Solar [LP]' } });
    const r1 = rodar(env, ID.sync, cmd({ nodeId: 4, sensorId: 254, type: 24, payload: '10' }));
    assert.equal(saida(r1, 1)[0].status, 'mailbox_enqueued');
    const r2 = rodar(env, ID.sync, cmd({ nodeId: 4, sensorId: 254, type: 24, payload: '20' }));
    const s2 = saida(r2, 1).map((m) => m.status);
    assert.deepEqual(s2, ['error', 'mailbox_enqueued']);
    rodar(env, ID.sync, cmd({ nodeId: 4, sensorId: 5 }));
    const fila = env.global.get('m360_mailbox')['0001:4'];
    assert.deepEqual(fila.map((q) => q.value), ['20', '1']);
});

teste('Caixa Postal: transport_ack nao despacha; leitura despacha e rele entra na fila de ACK', () => {
    const env = ambiente();
    nos(env, { '0001:4': { sketchName: 'Solar [LP]' } });
    rodar(env, ID.sync, cmd({ nodeId: 4, sensorId: 254, type: 24, payload: '20' }));
    rodar(env, ID.sync, cmd({ nodeId: 4, sensorId: 5 }));

    rodar(env, ID.sync, eco({ nodeId: 4, direction: 'transport_ack', ack: 1 }));
    assert.equal(env.global.get('m360_mailbox')['0001:4'].length, 2);

    const r = rodar(env, ID.sync, eco({ nodeId: 4, sensorId: 11, type: 0, payload: '21.5' }));
    assert.deepEqual(saida(r, 0).map((m) => m.topic).sort(),
        ['m360/DF/0001/in/4/254/1/0/24', 'm360/DF/0001/in/4/5/1/0/2'].sort());
    assert.equal(env.global.get('m360_mailbox')['0001:4'], undefined);
    const st = env.contexts[ID.sync].get('gw_state')['0001'];
    assert.equal(st.waiting, true);
    assert.equal(st.currentItem.targetSensor, 5);
    assert.equal(sucesso(rodar(env, ID.sync, eco({ nodeId: 4, sensorId: 5 }))).length, 1);
});

teste('Caixa Postal: comando vencido nao sai', () => {
    const env = ambiente();
    nos(env, { '0001:4': { sketchName: 'Solar [LP]' } });
    env.global.set('m360_mailbox', { '0001:4': [{ sensorId: 5, command: 1, type: 2, value: '1',
        desc: 'x', enqueuedAt: Date.now() - 31 * 60 * 1000 }] });
    const r = rodar(env, ID.sync, eco({ nodeId: 4, sensorId: 11, type: 0, payload: '21.5' }));
    assert.equal(saida(r, 0).length, 0);
    assert.equal(saida(r, 1)[0].status, 'error');
});

teste('REPRESENT: unicast so aos nos nao-LP do proprio gateway, nunca ao 255', () => {
    const env = ambiente();
    nos(env, {
        '0001:1': { sketchName: 'Solo [ON]' },
        '0001:4': { sketchName: 'Solar [LP]' },
        '0001:99': { sketchName: 'Reles [REP]' },
        '0002:7': { sketchName: 'Outro [ON]' },
        '0001:255': {},
    });
    const r = rodar(env, ID.sync, cmd({ nodeId: 255, sensorId: 255, command: 3, type: 19, payload: 'REPRESENT' }));
    env.avancar(5000);
    assert.deepEqual(saida(r, 0).map((m) => m.topic),
        ['m360/DF/0001/in/1/255/3/0/19', 'm360/DF/0001/in/99/255/3/0/19']);
});

teste('Rejeita broadcast 255 que nao e REPRESENT e nodeId invalido', () => {
    const env = ambiente();
    for (const c of [cmd({ nodeId: 255 }), cmd({ nodeId: 'abc' }), cmd({ sensorId: 300 })]) {
        const r = rodar(env, ID.sync, c);
        assert.equal(saida(r, 0).length, 0);
        assert.equal(saida(r, 1)[0].rejected, true);
    }
});

teste('Bypass: desligar avisa pendentes; rele em bypass sai marcado bypass', () => {
    const env = ambiente();
    nos(env, { '0001:99': { sketchName: 'Reles [ON]' } });
    rodar(env, ID.sync, cmd());
    rodar(env, ID.sync, cmd({ sensorId: 32 }));
    const r = rodar(env, ID.sync, { payload: 'DISABLE_ACK_SYNC' });
    assert.deepEqual(saida(r, 1).map((m) => m.sensorId), [31, 32]);
    const b = saida(rodar(env, ID.sync, cmd()), 1)[0];
    assert.equal(b.status, 'success');
    assert.equal(b.bypass, true);
});

teste('Timeout de no: [ON] usa 10x o intervalo; [LP] usa o intervalo', () => {
    const env = ambiente();
    nos(env, {
        '0001:99': { sketchName: 'Reles [ON]', intervalMin: 1, lastSeen: Date.now() - 1000 },
        '0001:4': { sketchName: 'Solar [LP]', intervalMin: 30, lastSeen: Date.now() - 1000 },
    });
    for (const nodeId of [99, 4]) {
        rodar(env, ID.mapeia, eco({ nodeId, sensorId: 11, type: 0, payload: '20' }));
    }
    const n = env.global.get('mys_nodes');
    assert.equal(n['0001:99'].timeoutSec, 900);
    assert.equal(n['0001:4'].timeoutSec, 2700);
});

// ------------------------------------------------------------------ execucao
let falhas = 0;
for (const [nome, fn] of testes) {
    try { fn(); console.log('ok   ' + nome); }
    catch (e) { falhas++; console.log('FALHA ' + nome + '\n      ' + e.message.split('\n').join('\n      ')); }
}
console.log(`\n${testes.length - falhas}/${testes.length} passaram`);
process.exit(falhas ? 1 : 0);
