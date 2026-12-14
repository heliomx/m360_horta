// Testes das abas "MQTT", "Telegram Bot Interativo" e "IA Repórter" do flows.json.
// `node src/DRY/horta/nodered/tools/test_mqtt_telegram_ia.mjs`
// Rodar tambem com TZ=UTC: o servidor roda em container, e o fuso do processo
// nao pode mudar a hora do boletim.
import assert from 'node:assert/strict';
import { ambiente, rodar, saida, nos, executar, byId } from './nr_harness.mjs';

const ID = {
    watchdog: 'c4ab3d2aa1de6268',
    watchdogInject: 'a07d6e5c57987166',
    pub: '31b4efb799974b27',
    tradutor: 'f0ceed83774730fd',
    errLog: 'm360_global_error_log',
    telegram: 'fn_processa_comandos_telegram',
    boletim: 'fn_formatar_boletim_previsao',
    radar: '0d61733e2abf2137',
    snapshot: '2aa78207a5e244e8',
    tgApi: '464d4b6241734a71',
    tgDebug: '49352e3014f88c90',
    reenvio: 'fn_telegram_reenvio_relatorio',
    filtroVazao: '78dc1903f4fa5b12',
};
const CONVITE = 'segredo-123';

const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);
const so = (r) => saida(r, 0);
const tg = (env, text, chatId = 555, firstName = 'Ana') =>
    rodar(env, ID.telegram, { payload: { chatId, content: text, from: { first_name: firstName } } }).ret.payload.content;

// ------------------------------------------------------------ MQTT: injects de teste
teste('Pub: topico nativo no gateway do inject e payload sempre string', () => {
    const env = ambiente();
    const m = so(rodar(env, ID.pub, { payload: { gwCar: '0002', nodeId: 99, sensorId: 31, type: 2, payload: 1 } }))[0];
    assert.equal(m.topic, 'm360/DF/0002/in/99/31/1/0/2');
    assert.equal(m.payload, '1');
});

teste('Pub: gateway desconhecido e comando sem nodeId sao descartados com erro', () => {
    const env = ambiente();
    let r = rodar(env, ID.pub, { payload: { gwCar: '0009', nodeId: 1 } });
    assert.equal(r.ret, null);
    assert.equal(r.errors.length, 1);
    r = rodar(env, ID.pub, { payload: { action: 'REPRESENT' } });
    assert.equal(r.ret, null, 'objeto sem nodeId nao pode virar envelope JSON em .../in');
    assert.equal(r.errors.length, 1);
});

teste('Tradutor -> Pub: REPRESENT, FORCE_UPDATE e DEBUG viram I_... 48 com a string exata', () => {
    const env = ambiente();
    for (const [acao, payload] of [['REPRESENT', 'REPRESENT'], ['FORCE_UPDATE', 'FORCE_UPDATE'], ['DEBUG', 'DEBUG_NET']]) {
        const t = rodar(env, ID.tradutor, { payload: { nodeId: 1, action: acao } }).ret;
        const m = so(rodar(env, ID.pub, t))[0];
        assert.equal(m.topic, 'm360/DF/0001/in/1/0/1/0/48');
        assert.equal(m.payload, payload);
    }
});

teste('Tradutor: acao desconhecida e descartada com aviso, nao vira REPRESENT', () => {
    const env = ambiente();
    const r = rodar(env, ID.tradutor, { payload: { nodeId: 1, action: 'REBOOT' } });
    assert.equal(r.ret, null);
    assert.equal(r.warns.length, 1);
});

teste('Log de erro global mostra o erro, nao o payload', () => {
    assert.equal(byId[ID.errLog].complete, 'error');
});

// ------------------------------------------------------------ Watchdog
teste('Watchdog: no [ON] sem heartbeat e ONLINE; vencido e OFFLINE; nunca visto e SEM DADOS', () => {
    const env = ambiente();
    nos(env, {
        '0001:1': { intervalMin: 1 },
        '0001:4': { intervalMin: 30, lastSeen: Date.now() - 20 * 60000, lastHeartbeat: Date.now() - 20 * 60000 },
        '0001:99': { intervalMin: 1, lastSeen: Date.now() - 10 * 60000 },
        '0002:99': { intervalMin: 1, lastSeen: undefined },
    });
    const linhas = so(rodar(env, ID.watchdog, {}))[0].payload;
    const st = Object.fromEntries(linhas.map((l) => [l.gateway + ':' + l.nodeId, l.status]));
    assert.deepEqual(st, { '0001:1': 'ONLINE', '0001:4': 'ONLINE', '0001:99': 'OFFLINE', '0002:99': 'SEM DADOS' });
    assert.ok(linhas.every((l) => !('ack' in l)), 'coluna ack saiu: lastAck nunca e gravado');
});

teste('Watchdog: no que dorme com heartbeat atrasado e SEM HEARTBEAT', () => {
    const env = ambiente();
    nos(env, { '0001:4': { intervalMin: 30, lastSeen: Date.now() - 60000, lastHeartbeat: Date.now() - 3 * 3600 * 1000 } });
    assert.equal(so(rodar(env, ID.watchdog, {}))[0].payload[0].status, 'SEM HEARTBEAT');
});

teste('Watchdog: inject dispara logo apos o deploy', () => {
    assert.equal(byId[ID.watchdogInject].once, true);
});

teste('Watchdog -> /status: status calculado aparece no Telegram', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '555' });
    nos(env, { '0001:1': { intervalMin: 1 }, '0001:99': { intervalMin: 1, lastSeen: Date.now() - 10 * 60000 } });
    rodar(env, ID.watchdog, {});
    const txt = tg(env, '/status');
    assert.match(txt, /Nó 0001\/01 \(Solo A\):\* ONLINE/);
    assert.match(txt, /Nó 0001\/99 \(Atuadores\):\* OFFLINE/);
});

// ------------------------------------------------------------ Telegram
teste('/status: 0 °C e 0 % sao leituras, nao N/A', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '555' });
    nos(env, { '0001:4': { values: { 11: 0, 12: 0 } } });
    const txt = tg(env, '/status');
    assert.match(txt, /Temperatura: \*0 °C\*/);
    assert.match(txt, /Umidade do Ar: \*0 %\*/);
});

teste('Convite: /start sem o segredo nao inscreve nem libera /status', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '1', TELEGRAM_INVITE_TOKEN: CONVITE });
    assert.match(tg(env, '/start', 777), /convite/);
    assert.match(tg(env, '/start convite', 777), /convite/);
    assert.deepEqual(env.global.get('telegram_subscribers') || [], []);
    assert.match(tg(env, '/status', 777), /Acesso restrito/);
    assert.match(tg(env, '/tempo', 777), /Acesso restrito/);
    assert.match(tg(env, '/id', 777), /777/, '/id continua aberto');
});

teste('Convite: /start <segredo> inscreve, libera /status e nao troca o chat principal', () => {
    const env = ambiente({ TELEGRAM_INVITE_TOKEN: CONVITE });
    env.global.set('TELEGRAM_CHAT_ID', '1');
    tg(env, '/start ' + CONVITE, 777);
    assert.deepEqual(env.global.get('telegram_subscribers').map((s) => s.chatId), [777]);
    assert.equal(env.global.get('TELEGRAM_CHAT_ID'), '1');
    assert.doesNotMatch(tg(env, '/status', 777), /Acesso restrito/);
});

teste('Convite: sem TELEGRAM_INVITE_TOKEN ninguem se inscreve, e o motivo vai ao log', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '1' });
    const r = rodar(env, ID.telegram, { payload: { chatId: 777, content: '/start ' } });
    assert.deepEqual(env.global.get('telegram_subscribers') || [], []);
    assert.equal(r.warns.length, 1);
    assert.doesNotMatch(tg(env, '/status', 1), /Acesso restrito/, 'o chat principal segue com acesso');
});

teste('Telegram: nome com _ ou * sai escapado (senao o Markdown quebra e o Telegram da 400)', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '1' });
    assert.match(tg(env, '/id', 777, 'jo_ao*'), /jo\\_ao\\\*/);
});

teste('/tempo: sem previsao diz quando chega; com boletim mostra a janela de 6 h', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '555' });
    assert.match(tg(env, '/tempo'), /próximo boletim/);
    env.flow.set('previsao_tempo', { tempExt: 25, probChuvaMax: 40, precipTotal6h: 3.2, janelaHoras: 6 });
    assert.match(tg(env, '/tempo'), /Chuva próx\. 6h:\* \*40% \(3\.2 mm\)/);
});

// ------------------------------------------------------------ Boletim
const SP = -3 * 3600 * 1000;
function horasSP(n) { // `time` da Open-Meteo: hora de Brasilia sem offset
    const base = Math.floor(Date.now() / 3600000) * 3600000;
    return Array.from({ length: n }, (_, k) => new Date(base + (k - 12) * 3600000 + SP).toISOString().slice(0, 16));
}

teste('Boletim: hora corrente e saudacao pela hora de Brasilia, qualquer que seja o TZ do processo', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '555' });
    const times = horasSP(24);
    const temps = times.map((_, i) => i); // temperatura = indice: denuncia a hora escolhida
    rodar(env, ID.boletim, { payload: { utc_offset_seconds: -10800, hourly: { time: times, temperature_2m: temps } } });
    const esperado = times.reduce((best, s, i) =>
        Math.abs(Date.parse(s + 'Z') - SP - Date.now()) < Math.abs(Date.parse(times[best] + 'Z') - SP - Date.now()) ? i : best, 0);
    assert.equal(env.flow.get('previsao_tempo').tempExt, esperado);
    const horaSP = new Date(Date.now() + SP).getUTCHours();
    const r = rodar(env, ID.boletim, { payload: { utc_offset_seconds: -10800, hourly: { time: times, temperature_2m: temps } } });
    const texto = so(r)[0].payload.content;
    const faixa = horaSP < 9 ? '06:00' : horaSP < 14 ? '11:00' : horaSP < 19 ? '16:00' : '21:00';
    assert.ok(texto.includes('(' + faixa + ')'), 'saudacao da faixa ' + faixa + ', hora SP ' + horaSP);
});

teste('Boletim: Open-Meteo sem horas nao manda "Condicoes Ideais"', () => {
    const env = ambiente({ TELEGRAM_CHAT_ID: '555' });
    const r = rodar(env, ID.boletim, { payload: { hourly: { time: [] } } });
    assert.equal(r.ret, null);
    assert.equal(r.errors.length, 1);
});

// ------------------------------------------------------------ IA Reporter: Radar
const LOG = (gw, rest, payload) => ({ timestamp: new Date().toISOString(), dir: 'IN', topic: 'm360/DF/' + gw + '/' + rest, payload });

teste('Radar: logs de outro gateway ficam fora do texto e das metricas', () => {
    const env = ambiente({ GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' });
    env.global.set('mqtt_logs', [
        LOG('0001', 'out/4/11/1/0/0', '20'),
        LOG('0002', 'out/4/11/1/0/0', '40'),
        LOG('0002', 'out/events', 'node_lost'),
    ]);
    const m = rodar(env, ID.radar, {}).ret;
    assert.equal(m.currentMetrics.tempMax, 20);
    assert.equal(m.currentMetrics.nodeLostEvents, 0);
    assert.doesNotMatch(m.payload.contents[0].parts[0].text, /\/0002\/out/);
});

teste('Filtro Vazao -> Radar: volume do dia e o acumulado desde o ultimo fechamento', () => {
    const env = ambiente({ GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' });
    // Filtro (aba ACK): leitura anterior de 6 L/min ha 300 s -> +30 L no acumulador de 100 L
    const k = '0001_99_21';
    env.flow.set('flow_ts_node_' + k, Date.now() - 300000);
    env.flow.set('flow_rate_node_' + k, 6);
    env.global.set('flow_vol_node_' + k, 100);
    rodar(env, ID.filtroVazao, { payload: { gwCar: '0001', nodeId: 99, sensorId: 21, command: 1, ack: 0, type: 34, payload: '6' } });
    assert.ok(Math.abs(env.global.get('flow_vol_node_' + k) - 130) < 0.1);
    // Fechamento de ontem com 90 L no acumulador
    env.global.set('m360_daily_metrics_ultimo', { date: '2000-01-01', flowVolumeTotalL: 90 });
    const m = rodar(env, ID.radar, {}).ret;
    assert.equal(m.currentMetrics.flowVolumeL, 40);
    assert.equal(env.global.get('m360_daily_metrics_prev').date, '2000-01-01');
});

teste('Radar: segunda execucao no mesmo dia mantem o D-1 de ontem', () => {
    const env = ambiente({ GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' });
    env.global.set('flow_vol_node_0001_99_21', 50);
    env.global.set('m360_daily_metrics_ultimo', { date: '2000-01-01', flowVolumeTotalL: 20 });
    rodar(env, ID.radar, {});
    const m = rodar(env, ID.radar, {}).ret; // reenvio manual depois de falha do Gemini
    assert.equal(env.global.get('m360_daily_metrics_prev').date, '2000-01-01');
    assert.equal(m.currentMetrics.flowVolumeL, 30);
    assert.match(m.payload.contents[0].parts[0].text, /"date": "2000-01-01"/);
});

teste('Radar: snapshot antigo (flowVolumeL era o total) serve de base; sem nenhum, volume null', () => {
    const env = ambiente({ GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' });
    env.global.set('flow_vol_node_0001_99_21', 50);
    assert.equal(rodar(env, ID.radar, {}).ret.currentMetrics.flowVolumeL, null);
    const env2 = ambiente({ GEMINI_API_KEY: 'k', TELEGRAM_BOT_TOKEN: 't' });
    env2.global.set('flow_vol_node_0001_99_21', 50);
    env2.global.set('m360_daily_metrics_prev', { date: '2000-01-01', flowVolumeL: 45 });
    assert.equal(rodar(env2, ID.radar, {}).ret.currentMetrics.flowVolumeL, 5);
});

// ------------------------------------------------------------ IA Reporter: Snapshot e reenvio
const gemini = (text, extra = {}) => ({
    payload: { candidates: [text === null ? { finishReason: 'SAFETY' } : { content: { parts: [{ text }] } }] },
    gemini_key: 'G', telegram_token: 'T', telegram_chat_id: '1', ...extra,
});

teste('Snapshot: resposta sem parts (SAFETY) nao derruba o no', () => {
    const env = ambiente();
    const r = rodar(env, ID.snapshot, gemini(null));
    assert.equal(r.ret, null);
    assert.match(r.errors[0], /SAFETY/);
});

teste('Snapshot: texto longo sai em partes de ate 4096, sem chat duplicado e sem segredos', () => {
    const env = ambiente();
    env.global.set('telegram_subscribers', [{ chatId: 1 }, { chatId: 2 }]);
    const linhas = Array.from({ length: 300 }, (_, i) => 'linha ' + i + ' ' + 'x'.repeat(30));
    const msg = gemini(linhas.join('\n'));
    const out = so(rodar(env, ID.snapshot, msg));
    assert.ok(out.length >= 6 && out.length % 2 === 0);
    assert.deepEqual([...new Set(out.map((m) => m.payload.chat_id))], ['1', '2']);
    assert.ok(out.every((m) => m.payload.text.length <= 4096));
    assert.match(out[0].payload.text, /^\(1\/\d+\)\n/);
    const deChat1 = out.filter((m) => m.payload.chat_id === '1').map((m) => m.payload.text.replace(/^\(\d+\/\d+\)\n/, ''));
    assert.equal(deChat1.join('\n'), linhas.join('\n'), 'as partes recompoem o texto');
    assert.ok(!('gemini_key' in msg) && !('telegram_token' in msg) && !('telegram_chat_id' in msg));
});

teste('Reenvio: 400 do Markdown reenvia uma vez em texto puro; o resto vai ao log', () => {
    const env = ambiente();
    const m = so(rodar(env, ID.snapshot, gemini('*oi_')))[0];
    m.statusCode = 400; m.headers = { 'content-type': 'x' }; m.payload = '{"ok":false}';
    let r = rodar(env, ID.reenvio, m);
    const retry = saida(r, 0)[0];
    assert.deepEqual(retry.payload, { chat_id: '1', text: '*oi_' });
    assert.ok(!('headers' in retry));
    retry.statusCode = 400;
    r = rodar(env, ID.reenvio, retry);
    assert.equal(saida(r, 0).length, 0, 'nao reenvia em laco');
    assert.equal(saida(r, 1).length, 1);
    assert.equal(r.errors.length, 1);
    assert.deepEqual(byId[ID.tgApi].wires, [[ID.reenvio]]);
    assert.deepEqual(byId[ID.reenvio].wires, [[ID.tgApi], [ID.tgDebug]]);
});

executar(testes);
