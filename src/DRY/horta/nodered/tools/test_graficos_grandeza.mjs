// Testes dos Graficos por Grandeza (aba ACK Handling): series montadas pela
// apresentacao, agrupadas por V_*. Rodar: node src/DRY/horta/nodered/tools/test_graficos_grandeza.mjs
import assert from 'node:assert/strict';
import { ambiente, rodar, saida, nos, executar } from './nr_harness.mjs';

const FN = 'fn_graficos_grandeza';
const SOLO = 0, TEMP = 1, UMID_AR = 2, BAT = 3;
const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);

const leitura = (gwCar, nodeId, sensorId, type, payload, extra = {}) =>
    ({ payload: { gwCar, nodeId, sensorId, command: 1, ack: 0, type, payload, direction: 'sensor', ...extra } });

function montar(gw = '0003') {
    const env = ambiente();
    env.global.set('m360_ui_gw', gw);
    nos(env, {
        '0003:1': { childs: { 1: { tipo: 'S_MOISTURE', de: 'Set1_10cm' }, 3: { tipo: 'S_MOISTURE', de: 'Set2_30cm' },
            9: { tipo: 'S_TEMP', de: 'T.Solo' }, 11: { tipo: 'S_TEMP', de: 'T.Ar' }, 12: { tipo: 'S_HUM', de: 'UR.Ar' } } },
        '0003:99': { childs: { 21: { tipo: 'S_WATER', de: 'Vazao.Irrig' } } },
        '0001:1': { childs: { 1: { tipo: 'S_MOISTURE', de: '1M_10cm' } } },
    });
    return env;
}

teste('solo V_LEVEL vira % (alto = seco) na serie "No <id> · <rotulo>"', () => {
    const env = montar();
    for (const [adc, pct] of [['1023', 0], ['0', 100], ['512', 50]]) {
        env.flow.set('hist_g_solo_0003', []);
        const [m] = saida(rodar(env, FN, leitura('0003', 1, 1, 37, adc)), SOLO);
        assert.deepEqual([m.topic, m.payload], ['Nó 1 · Set1_10cm', pct], adc);
    }
});

teste('cada grandeza vai para o seu grafico; temperatura de solo e de ar juntas', () => {
    const env = montar();
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 9, 0, '21.5')), TEMP)[0].topic, 'Nó 1 · T.Solo');
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 11, 0, '28.0')), TEMP)[0].topic, 'Nó 1 · T.Ar');
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 12, 1, '64')), UMID_AR)[0].payload, 64);
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 255, 38, '3.9')), BAT)[0].topic, 'Nó 1 · Bateria');
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 3, 3, '41.5')), SOLO)[0].payload, 41.5); // V_PERCENTAGE
});

teste('vazao, apresentacao, ACK de transporte e payload nao numerico ficam de fora', () => {
    const env = montar();
    for (const msg of [leitura('0003', 99, 21, 34, '2.1'), leitura('0003', 1, 1, 37, 'Set1_10cm', { command: 0 }),
        leitura('0003', 1, 1, 37, '400', { ack: 1 }), leitura('0003', 1, 1, 37, 'nan')]) {
        assert.equal(rodar(env, FN, msg).ret, null, JSON.stringify(msg.payload));
    }
});

teste('no maximo um ponto a cada 10 min por serie; outra serie nao espera', () => {
    const env = montar();
    assert.ok(rodar(env, FN, leitura('0003', 1, 1, 37, '500')).ret);
    assert.equal(rodar(env, FN, leitura('0003', 1, 1, 37, '510')).ret, null);
    assert.ok(rodar(env, FN, leitura('0003', 1, 3, 37, '520')).ret);
    const h = env.flow.get('hist_g_solo_0003');
    h[0].ts -= 10 * 60000; // primeiro ponto ha 10 min
    assert.ok(rodar(env, FN, leitura('0003', 1, 1, 37, '530')).ret);
    assert.equal(env.flow.get('hist_g_solo_0003').length, 3);
});

teste('leitura de outro gateway entra no historico dele e nao vai para a tela', () => {
    const env = montar('0003');
    assert.equal(rodar(env, FN, leitura('0001', 1, 1, 37, '300')).ret, null);
    assert.equal(env.flow.get('hist_g_solo_0001')[0].topic, 'Nó 1 · 1M_10cm');
});

teste('replay: limpa cada grafico, poe o titulo do gateway e oculta os vazios', () => {
    const env = montar('0003');
    rodar(env, FN, leitura('0003', 1, 1, 37, '500'));
    const r = rodar(env, FN, { topic: 'init', init: true });
    const outs = r.ret;
    assert.equal(outs.length, 4);
    assert.deepEqual(outs[SOLO][0].payload, []);
    assert.equal(outs[SOLO][0].visible, true);
    assert.match(outs[SOLO][0].ui_update.chartOptions.title.text, /GW 0003/);
    assert.equal(outs[SOLO].length, 2);
    assert.equal(outs[TEMP][0].visible, false);
    // grafico oculto reaparece com o primeiro ponto
    assert.equal(saida(rodar(env, FN, leitura('0003', 1, 9, 0, '20')), TEMP)[0].visible, true);
});

teste('replay respeita o teto de pontos por grafico', () => {
    const env = montar('0003');
    const agora = Date.now();
    env.flow.set('replay_max_pontos', 50);
    env.flow.set('hist_g_temp_0003', Array.from({ length: 400 }, (_, i) =>
        ({ topic: 'Nó 1 · T.Ar', payload: i, ts: agora - (400 - i) * 600000 })).filter((p) => agora - p.ts < 7 * 86400000));
    const outs = rodar(env, FN, { topic: 'init' }).ret;
    assert.equal(outs[TEMP].length - 1, 50);
});

executar(testes);
