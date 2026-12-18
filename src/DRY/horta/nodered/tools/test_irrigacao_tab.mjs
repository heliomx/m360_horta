// Testes das abas "Irrigação", "Fluxo 2 - Solenóides" e "Fluxo 2 - Bombas" do flows.json.
// `node src/DRY/horta/nodered/tools/test_irrigacao_tab.mjs`
import assert from 'node:assert/strict';
import { ambiente, rodar, saida, nos, executar } from './nr_harness.mjs';

const ID = {
    ctrlA: 'fn_controlador_canteiro_a',
    coletor: 'fn_coletor_telemetria_b',
    motorB: 'fn_motor_regras_canteiro_b',
    formatador: 'fn_formatador_telegram',
    parser: 'fn_parser_previsao_tempo',
    recon: 'fn_reconciliador_irrigacao',
    solDispatch: 'fn_solenoides_dispatch',
    bomDispatch: 'fn_bombas_dispatch',
    solFeedback: 'fn_solenoides_feedback',
    bomFeedback: 'fn_bombas_feedback',
    dropdown: 'ebedc6108943d61b',
};
const HORA = 3600 * 1000;

const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);
const prazos = (env) => env.global.get('m360_irrig_deadlines') || {};
const offs = (r) => saida(r, 0).map((m) => m.payload).filter((p) => p.payload === '0');

// ------------------------------------------------------------ Reconciliador
teste('Reconciliador: prazo vencido manda um OFF ao gateway do prazo e apaga o registro', () => {
    const env = ambiente();
    env.global.set('m360_irrig_deadlines', {
        '0002:32': { child: 32, gwCar: '0002', canteiro: 'B', until: Date.now() - 10000 },
        '0001:31': { child: 31, gwCar: '0001', canteiro: 'A', until: Date.now() - 1000 }, // dentro da folga
    });
    const r = rodar(env, ID.recon, {});
    assert.deepEqual(offs(r).map((p) => [p.gwCar, p.nodeId, p.sensorId]), [['0002', 99, 32]]);
    assert.deepEqual(Object.keys(prazos(env)), ['0001:31']);
});

teste('Reconciliador: bombas 38/39 nunca; solenoide orfao so depois de 660 s', () => {
    const env = ambiente();
    nos(env, { '0001:99': { values: { 31: '1', 38: '1', 39: '1' }, lastSeen: Date.now() } });
    env.contexts[ID.recon] = undefined;
    rodar(env, ID.recon, {}); // arma o relogio do 31
    const ctx = env.contexts[ID.recon];
    ctx.set('valve_since', { '0001:31': Date.now() - 600000 });
    assert.equal(offs(rodar(env, ID.recon, {})).length, 0);
    ctx.set('valve_since', { '0001:31': Date.now() - 661000 });
    const r = rodar(env, ID.recon, {});
    assert.deepEqual(offs(r).map((p) => p.sensorId), [31]);
    assert.equal(saida(r, 1)[0].telegram_event.canteiro, 'A');
});

teste('Reconciliador: bomba 38 so no solo-gotejamento, orfa depois de 21 min', () => {
    for (const [perfil, esperado] of [['solo-gotejamento', [38]], ['hidroponia', []], [undefined, []]]) {
        const env = ambiente();
        nos(env, { '0003:99': { perfil, values: { 38: '1' }, lastSeen: Date.now() } });
        rodar(env, ID.recon, {}); // arma o relogio
        const ctx = env.contexts[ID.recon];
        ctx.set('valve_since', { '0003:38': Date.now() - 1250000 }); // 1200 s do failsafe + folga
        assert.equal(offs(rodar(env, ID.recon, {})).length, 0, String(perfil));
        ctx.set('valve_since', { '0003:38': Date.now() - 1261000 });
        const r = rodar(env, ID.recon, {});
        assert.deepEqual(offs(r).map((p) => p.sensorId), esperado, String(perfil));
        if (esperado.length) assert.match(saida(r, 1)[0].telegram_event.modo, /bomba de irrigacao 38/);
    }
});

teste('Reconciliador: setor 4 (34) so no solo-gotejamento, orfao depois de 11 min', () => {
    for (const [perfil, esperado] of [['solo-gotejamento', [34]], ['hidroponia', []]]) {
        const env = ambiente();
        nos(env, { '0003:99': { perfil, values: { 34: '1' }, lastSeen: Date.now() } });
        rodar(env, ID.recon, {});
        const ctx = env.contexts[ID.recon];
        ctx.set('valve_since', { '0003:34': Date.now() - 600000 });
        assert.equal(offs(rodar(env, ID.recon, {})).length, 0, perfil);
        ctx.set('valve_since', { '0003:34': Date.now() - 661000 });
        assert.deepEqual(offs(rodar(env, ID.recon, {})).map((p) => p.sensorId), esperado, perfil);
    }
});

teste('Reconciliador: no calado nao gera OFF nem alerta repetido', () => {
    const env = ambiente();
    nos(env, { '0001:99': { values: { 32: '1' }, lastSeen: Date.now() - 700000 } });
    rodar(env, ID.recon, {});
    env.contexts[ID.recon].set('valve_since', { '0001:32': Date.now() - 900000 });
    assert.equal(offs(rodar(env, ID.recon, {})).length, 0);
});

teste('Reconciliador + Formatador: orfao fora da principal nao vira "Canteiro A"', () => {
    const env = ambiente({ TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_ID: '1' });
    nos(env, { '0002:99': { values: { 31: '1' }, lastSeen: Date.now() } });
    rodar(env, ID.recon, {});
    env.contexts[ID.recon].set('valve_since', { '0002:31': Date.now() - 700000 });
    const ev = saida(rodar(env, ID.recon, {}), 1)[0];
    assert.equal(ev.telegram_event.canteiro, '?');
    const txt = rodar(env, ID.formatador, ev).ret.payload.text;
    assert.ok(!txt.includes('Canteiro A'), txt);
});

// ------------------------------------------------------------ Controlador A x Reconciliador
teste('Controlador A: ON string, prazo numerico, um unico OFF no fim', () => {
    const env = ambiente();
    const r = rodar(env, ID.ctrlA, { payload: { duracao_segundos: 300 } });
    const on = saida(r, 0)[0].payload;
    assert.deepEqual([on.gwCar, on.sensorId, on.payload], ['0001', 31, '1']);
    assert.equal(typeof prazos(env)['0001:31'].until, 'number');
    assert.equal(offs(rodar(env, ID.recon, {})).length, 0); // antes do prazo
    env.avancar(300000);
    assert.deepEqual(offs(r).map((p) => p.sensorId), [31]);
    assert.equal(prazos(env)['0001:31'], undefined);
});

teste('Controlador A: timer da rega anterior nao fecha a nova', () => {
    const env = ambiente();
    const r1 = rodar(env, ID.ctrlA, { payload: { duracao_segundos: 300 } });
    env.avancar(200000);
    const r2 = rodar(env, ID.ctrlA, { payload: { duracao_segundos: 300 } });
    env.avancar(100000); // vence o timer da 1a
    assert.equal(offs(r1).length, 0);
    assert.ok(prazos(env)['0001:31']);
    env.avancar(200000); // vence o da 2a
    assert.equal(offs(r2).length, 1);
});

teste('Formatador: sem TELEGRAM_CHAT_ID nao envia', () => {
    const env = ambiente({ TELEGRAM_BOT_TOKEN: 't' });
    const r = rodar(env, ID.formatador, { telegram_event: { canteiro: 'A', status: 'INICIADA', duracao: 300 } });
    assert.equal(r.ret, null);
});

// ------------------------------------------------------------ Coletor
teste('Coletor: solo do No 2 (tipo 37 ou 3) so da principal, sem ACK de transporte', () => {
    const env = ambiente();
    const leitura = (o) => ({ payload: { gwCar: '0001', nodeId: 2, sensorId: 1, command: 1, ack: 0, type: 37, payload: '612', ...o } });
    for (const ruim of [{ gwCar: '0002' }, { ack: 1 }, { type: 35 }, { command: 0 }]) {
        rodar(env, ID.coletor, leitura(ruim));
        assert.equal(env.flow.get('solo_b_readings'), undefined, JSON.stringify(ruim));
    }
    rodar(env, ID.coletor, leitura({}));
    assert.equal(env.flow.get('solo_b_readings')[1].val, 612);
    rodar(env, ID.coletor, { payload: { gwCar: '0001', nodeId: 4, sensorId: 11, command: 1, ack: 0, type: 0, payload: '27.5' } });
    const clima = env.flow.get('clima_dht11');
    assert.equal(clima.temp, 27.5);
    assert.equal(typeof clima.ts, 'number');
});

// ------------------------------------------------------------ Motor B
function motor({ mediana, chuva = 0, agroIdade = 0 }) {
    const env = ambiente();
    const agora = Date.now();
    env.flow.set('solo_b_readings', { 1: { val: mediana, ts: agora } });
    env.flow.set('clima_dht11', { temp: 22, hum: 60, ts: agora });
    env.flow.set('agro_meteo', { probChuvaMax: chuva, radAtual: 0, pontoOrvalho: -10, updatedAt: agora - agroIdade });
    const r = rodar(env, ID.motorB, {});
    return { env, on: saida(r, 0).map((m) => m.payload) };
}

teste('Motor B: faixas de decisao (escala alto = seco)', () => {
    assert.equal(motor({ mediana: 300 }).on.length, 0);                // umido
    assert.equal(motor({ mediana: 600, chuva: 80 }).on.length, 0);     // chuva adia
    assert.equal(motor({ mediana: 750, chuva: 80 }).on.length, 1);     // estresse critico vence a chuva
    const { env, on } = motor({ mediana: 800 });
    assert.deepEqual([on[0].gwCar, on[0].sensorId, on[0].payload], ['0001', 32, '1']);
    assert.ok(prazos(env)['0001:32'].until <= Date.now() + 600000);
});

teste('Motor B: espera a rega do Canteiro A (MUX: ligar o B cortaria o A)', () => {
    const env = ambiente();
    const agora = Date.now();
    env.global.set('m360_irrig_deadlines', { '0001:31': { child: 31, gwCar: '0001', until: agora + 120000 } });
    env.flow.set('solo_b_readings', { 1: { val: 800, ts: agora } });
    assert.equal(saida(rodar(env, ID.motorB, {}), 0).length, 0);
    assert.equal(env.flow.get('last_irrig_b_time'), undefined); // nao consome o soak
    env.global.set('m360_irrig_deadlines', { '0002:31': { child: 31, gwCar: '0002', until: agora + 120000 } });
    assert.equal(saida(rodar(env, ID.motorB, {}), 0).length, 1); // rega de outro gateway nao bloqueia
});

teste('Motor B: previsao com mais de 2 h nao adia a rega', () => {
    assert.equal(motor({ mediana: 690, chuva: 80 }).on.length, 0);
    assert.equal(motor({ mediana: 690, chuva: 80, agroIdade: 3 * HORA }).on.length, 1);
});

// ------------------------------------------------------------ Parser Open-Meteo
teste('Parser: hora corrente pela hora local da resposta, nao do servidor', () => {
    const env = ambiente();
    const OFF = -3 * HORA;
    const local0 = new Date(Date.now() + OFF);
    local0.setUTCHours(0, 0, 0, 0); // 00:00 de hoje em Brasilia, em "relogio local"
    const times = [], rads = [];
    for (let i = 0; i < 48; i++) {
        times.push(new Date(local0.getTime() + i * HORA).toISOString().slice(0, 16));
        rads.push(i);
    }
    const horaSP = new Date(Date.now() + OFF + 30 * 60000).getUTCHours(); // hora cheia mais proxima
    const r = rodar(env, ID.parser, { payload: { utc_offset_seconds: -10800, hourly: { time: times, shortwave_radiation_instant: rads } } });
    assert.equal(r.ret.payload.radAtual, horaSP);
});

// ------------------------------------------------------------ Painel manual
teste('Despachantes carimbam o gateway do painel', () => {
    const env = ambiente();
    env.global.set('m360_ui_gw', '0002');
    const solCmd = rodar(env, ID.solDispatch, { payload: { nodeId: 99, sensorId: 31, command: 1, type: 2, payload: '1' } }).ret[7];
    assert.equal(solCmd.payload.gwCar, '0002');
    assert.equal(solCmd.payload._buttonId, 'd24ac9884d836b5f');
    const bomCmd = rodar(env, ID.bomDispatch, { payload: { nodeId: 99, sensorId: 38, command: 1, type: 2, payload: '1' } }).ret[4];
    assert.equal(bomCmd.payload.gwCar, '0002');
});

teste('Dropdown: so nos 1..254 do gateway selecionado', () => {
    const env = ambiente();
    env.global.set('m360_ui_gw', '0001');
    nos(env, { '0001:255': {}, '0001:0': {}, '0002:7': {}, '0001:3': { lastSeen: Date.now() } });
    const op = rodar(env, ID.dropdown, { topic: 'init' }).ret[0].options.map((o) => o.value);
    assert.ok(!op.includes(255) && !op.includes(0) && !op.includes(7), JSON.stringify(op));
    assert.ok(op.includes(3));
});

// ------------------------------------------------------------ Feedback visual
const eco = (o) => ({ payload: { direction: 'sensor', gwCar: '0001', nodeId: 99, sensorId: 31,
    command: 1, ack: 0, type: 2, payload: '1', ...o } });

teste('Feedback: ACK de transporte nao acende botao', () => {
    const env = ambiente();
    for (const [fb, sid] of [[ID.solFeedback, 31], [ID.bomFeedback, 38]]) {
        const r = rodar(env, fb, eco({ sensorId: sid, ack: 1, direction: 'transport_ack' }));
        assert.equal(r.ret, null, fb);
    }
});

teste('Feedback: ligar B apaga A no painel, mesmo sem o eco de preempcao (MUX: 1 canal por vez)', () => {
    const env = ambiente();
    rodar(env, ID.solFeedback, eco({ sensorId: 31 }));
    rodar(env, ID.solFeedback, eco({ sensorId: 32 }));
    const st = env.flow.get('solenoid_states');
    assert.equal(st[31], false);
    assert.equal(st[32], true);
});

teste('Feedback: erro de botao desconhecido nao repinta o painel', () => {
    const env = ambiente();
    for (const fb of [ID.solFeedback, ID.bomFeedback]) {
        const r = rodar(env, fb, { status: 'error', buttonId: 'outro', gwCar: '0001', payload: 'Erro' });
        assert.equal(r.ret, null, fb);
    }
});

teste('Bombas por perfil: rotulos e cinza no solo-gotejamento, de volta na hidroponia', () => {
    const env = ambiente();
    const rot = (r) => [0, 1, 2, 3].map((i) => saida(r, i)[0]?.ui_update.label);
    const cor = (r, i) => saida(r, i)[0]?.ui_update.buttonColor;
    nos(env, { '0001:99': { perfil: 'hidroponia' }, '0002:99': { perfil: 'solo-gotejamento' } });
    assert.deepEqual(rot(rodar(env, ID.bomFeedback, { topic: 'init' })),
        ['Ligar Bomba NFT', 'Desligar Bomba NFT', 'Ligar Bomba Oxi', 'Desligar Bomba Oxi']);
    env.global.set('m360_ui_gw', '0002');
    let r = rodar(env, ID.bomFeedback, { topic: 'init' });
    assert.deepEqual(rot(r), ['Ligar Bomba Irrig.', 'Desligar Bomba Irrig.', 'Sem Oxi (solo)', 'Sem Oxi (solo)']);
    assert.equal(cor(r, 2), '#9ca3af');
    // Erro no 38: o reset de 2 s repinta os quatro e o 39 continua cinza.
    r = rodar(env, ID.bomFeedback, { status: 'error', buttonId: 'ad676d3d3b01fdfb', gwCar: '0002' });
    env.avancar(2100);
    assert.equal(cor(r, 2), '#9ca3af');
    assert.equal(cor(r, 0), '#0284c7');
    // Reflash para hidroponia: a 1a telemetria com perfil novo repinta com os rotulos de volta.
    nos(env, { '0002:99': { perfil: 'hidroponia' } });
    r = rodar(env, ID.bomFeedback, { payload: { gwCar: '0002', nodeId: 99, sensorId: 21, command: 1, ack: 0, type: 34, payload: '0' } });
    assert.deepEqual(rot(r), ['Ligar Bomba NFT', 'Desligar Bomba NFT', 'Ligar Bomba Oxi', 'Desligar Bomba Oxi']);
    // Sem mudanca de perfil, telemetria que nao e bomba nao repinta.
    r = rodar(env, ID.bomFeedback, { payload: { gwCar: '0002', nodeId: 99, sensorId: 21, command: 1, ack: 0, type: 34, payload: '0' } });
    assert.equal(r.ret, null);
});
teste('Bombas por perfil: Despachante recusa o 39 so no solo-gotejamento', () => {
    const env = ambiente();
    nos(env, { '0001:99': { perfil: 'hidroponia' }, '0002:99': { perfil: 'solo-gotejamento' } });
    const cmd = (sensorId) => ({ payload: { nodeId: 99, sensorId, command: 1, type: 2, payload: '1' } });
    env.global.set('m360_ui_gw', '0002');
    assert.equal(rodar(env, ID.bomDispatch, cmd(39)).ret, null);
    assert.equal(rodar(env, ID.bomDispatch, cmd(38)).ret[4].payload.sensorId, 38);
    env.global.set('m360_ui_gw', '0001');
    assert.equal(rodar(env, ID.bomDispatch, cmd(39)).ret[4].payload.sensorId, 39);
});
teste('Feedback: troca de gateway repinta todos os botoes', () => {
    const env = ambiente();
    assert.ok(rodar(env, ID.solFeedback, { topic: 'init' }).ret.every((o) => o !== null));
    assert.ok(rodar(env, ID.bomFeedback, { topic: 'init' }).ret.every((o) => o !== null));
});

executar(testes);
