// Testes do Painel de Valvulas (aba Fluxo 2 - Solenoides): botoes montados a partir
// da apresentacao do No 99. Rodar: node src/DRY/horta/nodered/tools/test_painel_valvulas.mjs
import assert from 'node:assert/strict';
import { ambiente, rodar, saida, nos, executar } from './nr_harness.mjs';

const FN = 'fn_valvulas_painel';
const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);

const B = (de) => ({ tipo: 'S_BINARY', de });
const HIDRO = { 31: B('Sol.CanteiroA'), 32: B('Sol.CanteiroB'), 33: B('Sol.CanteiroC'), 34: B('Perist.SuplA'),
    35: B('Perist.SuplB'), 36: B('Perist.pH+'), 37: B('Perist.pH-'), 38: B('BombaNFT'), 39: B('BombaOxi'),
    21: { tipo: 'S_WATER', de: 'Vazao.Irrig' } };
const SOLO = { 31: B('Sol.Setor1'), 32: B('Sol.Setor2'), 33: B('Sol.Setor3'), 34: B('Sol.Setor4'),
    21: { tipo: 'S_WATER', de: 'Vazao.Irrig' } };

const painel = (r) => saida(r, 0).at(-1).payload;
const cmds = (r) => saida(r, 1).map((m) => m.payload);
const linha = (p, id) => p.valvulas.find((v) => v.id === id);

function montar(gw, childs, values = {}) {
    const env = ambiente();
    env.global.set('m360_ui_gw', gw);
    nos(env, { [gw + ':99']: { childs, values } });
    return env;
}

teste('solo-gotejamento: os 4 setores do DF-0003 viram botoes, com o rotulo do firmware', () => {
    const env = montar('0003', SOLO);
    const p = painel(rodar(env, FN, { topic: 'init', init: true }));
    assert.equal(p.gw, '0003');
    assert.deepEqual(p.valvulas.map((v) => [v.id, v.rotulo]),
        [[31, 'Sol.Setor1'], [32, 'Sol.Setor2'], [33, 'Sol.Setor3'], [34, 'Sol.Setor4']]);
});

teste('hidroponia: so 31-33; peristalticas e bombas ficam no painel Bombas', () => {
    const env = montar('0001', HIDRO, { 32: '1' });
    const p = painel(rodar(env, FN, { topic: 'init', init: true }));
    assert.deepEqual(p.valvulas.map((v) => v.id), [31, 32, 33]);
    assert.equal(linha(p, 32).ligada, true);
    assert.equal(linha(p, 32).corLigar, '#10b981');
});

teste('setor novo apresentado aparece na proxima atualizacao de nos, sem init', () => {
    const env = montar('0003', { 31: B('Sol.Setor1') });
    rodar(env, FN, { topic: 'init', init: true });
    nos(env, { '0003:99': { childs: { ...SOLO, 35: B('Sol.Setor5') } } });
    const p = painel(rodar(env, FN, { payload: { nodeId: 99, command: 0 } }));
    assert.deepEqual(p.valvulas.map((v) => v.id), [31, 32, 33, 34, 35]);
});

teste('atualizacao de nos sem mudanca nao reenvia o painel', () => {
    const env = montar('0003', SOLO);
    rodar(env, FN, { topic: 'init', init: true });
    assert.equal(saida(rodar(env, FN, { payload: { nodeId: 1, command: 1, type: 37 } }), 0).length, 0);
});

teste('clique no setor 4 manda comando nativo com payload string, gwCar e buttonId do painel', () => {
    const env = montar('0003', SOLO);
    rodar(env, FN, { topic: 'init', init: true });
    const r = rodar(env, FN, { payload: { acao: 'valvula', sensorId: 34, valor: '1' } });
    assert.deepEqual(cmds(r), [{ nodeId: 99, sensorId: 34, command: 1, type: 2, payload: '1', gwCar: '0003', _buttonId: 'valv:34:1' }]);
    assert.equal(typeof cmds(r)[0].payload, 'string');
    assert.equal(linha(painel(r), 34).corLigar, '#f59e0b');
});

teste('clique em child que nao e valvula (38, 34 na hidroponia, valor invalido) e descartado', () => {
    for (const [gw, childs, sid, valor] of [['0003', SOLO, 38, '1'], ['0001', HIDRO, 34, '1'], ['0003', SOLO, 31, 'true']]) {
        const env = montar(gw, childs);
        rodar(env, FN, { topic: 'init', init: true });
        const r = rodar(env, FN, { payload: { acao: 'valvula', sensorId: sid, valor } });
        assert.equal(cmds(r).length, 0, gw + ' ' + sid + ' ' + valor);
        assert.equal(r.warns.length, 1);
    }
});

teste('eco de aplicacao liga o setor e apaga os outros (MUX, um canal por vez)', () => {
    const env = montar('0003', SOLO, { 31: '1' });
    rodar(env, FN, { topic: 'init', init: true });
    rodar(env, FN, { payload: { acao: 'valvula', sensorId: 34, valor: '1' } });
    const r = rodar(env, FN, { status: 'success', buttonId: 'valv:34:1', sensorId: 34, value: '1', gwCar: '0003' });
    const p = painel(r);
    assert.deepEqual(p.valvulas.filter((v) => v.ligada).map((v) => v.id), [34]);
    assert.equal(linha(p, 34).corLigar, '#10b981');
    assert.equal(linha(p, 31).corLigar, '#0284c7');
});

teste('ACK de transporte (ack 1) nao acende o botao', () => {
    const env = montar('0003', SOLO);
    rodar(env, FN, { topic: 'init', init: true });
    const r = rodar(env, FN, { payload: { nodeId: 99, sensorId: 34, command: 1, type: 2, ack: 1, payload: '1', gwCar: '0003', direction: 'transport_ack' } });
    assert.equal(saida(r, 0).length, 0);
});

teste('eco do No 99 de outro gateway nao pinta o painel', () => {
    const env = montar('0003', SOLO);
    rodar(env, FN, { topic: 'init', init: true });
    const r = rodar(env, FN, { payload: { nodeId: 99, sensorId: 31, command: 1, type: 2, ack: 0, payload: '1', gwCar: '0001' } });
    assert.equal(saida(r, 0).length, 0);
});

teste('erro do Sincronizador pinta de vermelho e volta ao normal depois de 2 s', () => {
    const env = montar('0003', SOLO);
    rodar(env, FN, { topic: 'init', init: true });
    rodar(env, FN, { payload: { acao: 'valvula', sensorId: 33, valor: '1' } });
    const r = rodar(env, FN, { status: 'error', buttonId: 'valv:33:1', gwCar: '0003' });
    assert.equal(linha(painel(r), 33).corLigar, '#ef4444');
    env.avancar(2000);
    assert.equal(r.sent.length, 1); // repintura enviada pelo timer
    assert.equal(linha(r.sent[0][0].payload, 33).corLigar, '#0284c7');
});

teste('troca de gateway refaz a lista e nao herda estado nem cores', () => {
    const env = montar('0003', SOLO, { 34: '1' });
    rodar(env, FN, { topic: 'init', init: true });
    rodar(env, FN, { payload: { acao: 'valvula', sensorId: 32, valor: '1' } });
    env.global.set('m360_ui_gw', '0001');
    nos(env, { '0001:99': { childs: HIDRO, values: {} }, '0003:99': { childs: SOLO, values: { 34: '1' } } });
    const p = painel(rodar(env, FN, { topic: 'init', init: true }));
    assert.deepEqual(p.valvulas.map((v) => v.id), [31, 32, 33]);
    assert.ok(p.valvulas.every((v) => !v.ligada && v.corLigar === '#0284c7'));
});

teste('Nó 99 ausente: painel vazio com temNo false', () => {
    const env = ambiente();
    env.global.set('m360_ui_gw', '0003');
    const p = painel(rodar(env, FN, { topic: 'init', init: true }));
    assert.deepEqual([p.temNo, p.valvulas.length], [false, 0]);
});

executar(testes);
