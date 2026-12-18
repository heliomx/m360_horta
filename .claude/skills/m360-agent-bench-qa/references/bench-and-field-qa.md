# Protocolos de Bancada Física, Estufa e QA Pré-Campo — M360

## Destino e Consumidor

Produzir evidência objetiva de bancada, auditoria de contrato cruzado e veredito **GO / GO CONDICIONADO / NO-GO** para que o engenheiro chefe decida com segurança encomendar PCBA, gravar firmware em campo ou executar cortes na estufa (placas M360 ou Backend Definitivo).

## 1. Protocolo de Bancada Física das Placas M360 (SM-7)

Usar `hardware/ARQUITETURA_FAMILIA.md` §9 como fonte viva de pendências e registrar cada medição com instrumento e valor:

- **Pré-PCBA (antes de fechar pedido JLCPCB):** conferir fisicamente pino 1 do RJ45, furos A4–A7 do Pro Mini com paquímetro, rotações SMD no visualizador 3D da JLCPCB, estoque LCSC dos itens críticos e banda real de 915 MHz do RFM95W (cuidado com marcação enganosa `"H RF96"` no CI; confirmar emissão em 916,8 MHz com RTL-SDR).
- **M360-LP (Nó Sensor):** validar chaveamento VSW das sondas (tensão zero fora da varredura), MUX 74HC4051 nos 6 canais de solo, leitura de bateria via A6 com correção por bandgap, corte limpo em 3,0 V sem laço de reset por 1 h, reed switch através da parede da caixa, corrente de sono no perfil bateria e fuses por ISP.
- **M360-ACT (Nó Atuador — P0 crítico):** antes de qualquer teste de relé, inspecionar a solda de **todos** os pinos do Pro Mini (A4 reed e A5 `/OE_N` em especial: sem solda, o buffer fica desabilitado e o firmware ecoa "ligado" com o conector parado) e medir **+5 V entre os pinos 7 e 8 do RJ45** com a fonte no J1 (≈ 2 V indica placa alimentada só pelo VCC do adaptador USB-serial); ligar, desligar e reiniciar repetidamente confirmando **zero relés fechando no boot**; validar failsafe sem rearme por ON repetido (600 s solenóides, 120 s peristálticas), preempção do MUX com eco do desligamento anterior, vazão YF-S201 sob tráfego de rádio (interrupção nunca bloqueada), CE do nRF24 no D2 (quando em header legado), repareamento por ímã 3 s sem mexer nos relés e RAM livre >= 512 B.
- **M360-GW (Gateway ESP8266):** medir trilho 3,3 V no osciloscópio com WiFi + rádio transmitindo juntos (não pode cair abaixo de 3,0 V nem resetar), LED verde por Q1, CE do nRF24 no D1, modo AP `M360-Config` no boot com ímã (sem apagar config) e factory reset por ímã 3 s após afastar nos primeiros 30 s.
- **Regras elétricas de instalação:** fonte do quadro travada em 5,0 V; USB e borne nunca alimentando juntos; gravação FTDI sem pino VCC.

## 2. Auditoria de Contrato Cross-Layer (Somente Leitura)

Executar `uv run "{skill-root}/scripts/audit_contracts.py" --project-root "{project-root}"` antes de qualquer corte e cruzar:
1. Pinagem da netlist KiCad vs. `nodeConfig.h` / `NODE_ITEMS[]`.
2. `NODE_ITEMS[]` / `nodeConfig.h` vs. `src/DRY/horta/inventario.md` (IDs de nós, `childId`, `S_*`, `V_*`, escalas).
3. `src/DRY/horta/inventario.md` vs. tópicos/children endereçados em `src/DRY/horta/nodered/flows.json` (e, em polyrepo, contra a configuração do Backend Definitivo em `modules.m360.backend_repo`).

## 3. Protocolos de Estufa e Paridade de Plataforma

- **Corte da estufa (protótipos -> placas M360):** proibido durante ciclo congelado do experimento A × B; exige 100 % dos itens SM-7 aprovados, medição de alcance da ACT dentro do quadro metálico, rega manual no Canteiro B confirmada pelo eco e roteiro escrito de rollback para os protótipos.
- **Paridade Node-RED <-> Backend Definitivo (E2):** conferir divergência de mensagens <= 0,1 % em 7 dias, critério único de online/offline, teste de kill durante rega com exatamente 1 OFF (SM-3 = 0), 20/20 confirmações por eco no corte das bombas (SM-2) e posse exclusiva de `mux99`, 38 e 39.
- **Relatório formal:** ao consolidar o resultado para decisão, acionar `bmad-facilitate` com o template `bench-test-report` — nunca declarar GO se houver item P0 não medido.

## 4. Captura Multi-Serial Simultânea em Bancada (Gateway + ACT + LP)

Para validar comunicação ponta a ponta em bancada com **Gateway**, **Nó Atuador (`M360-ACT`)** e **Nó Sensor (`M360-LP`)** conectados simultaneamente em portas seriais (`COM*`) distintas:

1. **Trava elétrica obrigatória (antes de plugar):**
   - Nunca alimentar pela USB/FTDI e pelo borne/bateria ao mesmo tempo.
   - Em `M360-ACT` ou `M360-LP` alimentados por fonte externa (`5,0 V` travada) ou bateria, desconectar o pino `VCC` do adaptador FTDI (usar apenas `TX`, `RX` e `GND`).
   - Fechar monitores seriais concorrentes (PlatformIO, Arduino IDE, PuTTY) nas mesmas portas `COM`.
2. **Descoberta e captura paralela (somente leitura):**
   - Listar as portas `COM*` ativas no sistema e identificar cada placa pelo cabeçalho de boot ou mapeamento informado pelo usuário.
   - Abrir todas as portas simultaneamente em `115200` baud (`MY_BAUD_RATE=115200`) via `uv run --with pyserial` (threads paralelas, `dsrdtr=False`, `rtscts=False` para evitar reset involuntário), gerando uma linha do tempo unificada com timestamp em milissegundos (`[HH:MM:SS.mmm] [GW|ACT|LP COMx] ...`).
3. **Correlação ponta a ponta com MQTT / Node-RED:**
   - Cruzar a linha do tempo serial com `get-mqtt-logs` do MCP `node-red` (somente leitura):
     - **Uplink:** `Nó LP` (serial) -> rádio -> `Gateway` (serial) -> `MQTT / Node-RED` (`present()`, leituras e bateria).
     - **Downlink + Eco:** `Node-RED / MQTT` -> `Gateway` (serial) -> rádio -> `Nó ACT` (serial) -> **eco de aplicação (`ack=0`, `V_STATUS=2`)** de volta ao `Node-RED` (confirmar também `command_send_failed` = 0 e zero relés fechando no boot).
4. **Teste ativo passo a passo de atracamento de relés via MQTT (medição por multímetro):**
   - **Trava P0 obrigatória antes do primeiro disparo:** obter confirmação explícita do usuário sobre qual `CAR` é a bancada isolada (ex.: `0002`, **jamais** `0001` em produção na estufa) e de que os contatos secos dos relés estão livres apenas para o multímetro (sem carga AC nem solenoides/bombas ligadas à água).
   - **Publicação MQTT:** via `uv run --with paho-mqtt` no broker configurado (`mqtt.viridiotech.com.br`), lendo credenciais fora do repositório em `%USERPROFILE%\.m360\mqtt.env` se o broker exigir autenticação (nunca gravar ou pedir senha no chat). Tópico nativo obrigatório: `m360/{UF}/{CAR}/in/99/{child}/1/0/2`, payload bruto `"1"` (liga) ou `"0"` (desliga), nunca envelope JSON.
   - **Sequência controlada (um canal por vez, aguardando confirmação do multímetro):**
     1. **Boot limpo (P0):** resetar a `M360-ACT` e confirmar **zero relés fechando no boot**.
     2. **Varredura canal a canal (`31–37` MUX + `38–39` bombas):** publicar `"1"` -> observar `GW` + `ACT` nas seriais -> confirmar continuidade `COM–NO` (e abertura `COM–NC`) no multímetro -> confirmar **eco de aplicação (`ack=0`, `V_STATUS=2`, `"1"`)** no MQTT -> publicar `"0"` e confirmar abertura + eco `"0"`.
     3. **Exclusão mútua do MUX (P0):** com um canal MUX (`31`) ligado, publicar `"1"` no canal seguinte (`32`) e confirmar abertura de `31` no multímetro + eco `"0"` antes/junto do atracamento de `32`.
     4. **Failsafe sem rearme (P0, opcional na mesma bateria):** manter 1 canal ligado (e enviar segundo `"1"` para provar ausência de rearme) confirmando desligamento autônomo no timeout do firmware (`120 s` peristálticas / `600 s` solenoides).
5. **Entrega:** consolidar evidências na matriz `Item | Critério | Medido | Evidência | Status` e emitir veredito **GO / GO CONDICIONADO / NO-GO**.

## 5. Diagnóstico de Saúde da Alimentação Solar de Nó LP (Painel + TP4056/TP4050 + 18650)

Baseado em `hardware/ARQUITETURA_FAMILIA.md` §4.1 e `src/DRY/horta/nos/04noodeSolarMini/esquema_eletrico.md` (cadeia canônica: `Painel Solar 6 V -> Diodo 1N4007 -> Módulo TP4056/TP4050 com DW01 + FS8205A (6 terminais: IN±, B±, OUT±) -> Célula 18650 -> J_VIN da M360-LP`).

### Pontos de medição (multímetro em bancada ou campo) e critérios

| Ponto | Faixa saudável (GO) | Atenção (GO CONDICIONADO) | Falha / Risco (NO-GO) | O que revela |
|---|---|---|---|---|
| **Painel em aberto (`V_oc`)** | `6,0 – 7,5 V` ao sol | `4,8 – 5,9 V` (nublado/sombra) | `< 4,5 V` ao sol pleno ou `> 8,2 V` | Painel degradado, sombra excessiva ou tensão aberta perigosa no frio (+0,3 %/°C) |
| **Entrada do carregador (`IN+ / IN-`)** | `4,5 – 6,8 V` sob sol (após 1N4007) | `4,1 – 4,49 V` (carga fraca/lenta) ou `6,9 – 7,5 V` | `< 4,0 V` sob sol (não carrega) ou **`> 7,5 V`** (máx. absoluto TP4056 = `8,0 V`) | Queda do 1N4007 esperada: `0,5 – 0,8 V` sob carga. Se `V_IN ≈ V_oc > 7,2 V`, diodo ausente ou em curto |
| **Bateria 18650 (`B+ / B-`)** | `3,60 – 4,22 V` (`4,10 – 4,22 V` cheia) | `3,31 – 3,59 V` (baixa; ainda regula 3,3 V) ou `3,00 – 3,30 V` (LDO MCP1700 em dropout) | **`> 4,25 V`** (sobrecarga perigosa) ou **`< 3,00 V`** (abaixo de `LP_VBAT_CUTOFF`; `< 2,50 V` = DW01 cortou / célula danificada) | Estado de carga (SoC), saúde da célula e margem contra laço de reset no BOD `2,7 V` durante TX de 120 mA |
| **Saída protegida (`OUT+ / OUT-`) vs. `B±`** | `\|V_bat - V_out\| <= 0,05 V` | `0,06 – 0,15 V` (conferir fiação/porta-bateria) | **`V_out ≈ 0 V` com `V_bat >= 3,0 V`** (DW01 travado ou 8205A aberto) ou queda `> 0,15 V` | Saúde do circuito de proteção `DW01 + FS8205A` e resistência série do porta-pilha (causa reset em TX) |
| **Regulador da M360-LP (`VCC 3,3 V`)** *(se medido)* | `3,25 – 3,35 V` (com `V_bat >= 3,4 V`) | Acompanha `V_bat` se `3,00 – 3,30 V` | `< 3,0 V` com `V_bat >= 3,5 V` ou `> 3,5 V` | Saúde do `MCP1700` ou curto/sobrecarga na placa LP |
| **Telemetria `child 255` vs. `B±`** *(se informado)* | Erro `<= 0,10 V` | Erro `0,11 – 0,20 V` (recalibrar A6/bandgap) | Erro `> 0,20 V` ou leitura travada em `3,3 V` abaixo de `3,3 V` | Valida calibração do divisor `2 MΩ / 1 MΩ` + correção bandgap (`ARQUITETURA_FAMILIA.md` §4.1) |

### Verificações complementares obrigatórias
- **Tipo do módulo:** confirmar 6 terminais (`IN±`, `B±`, `OUT±` com DW01 + 8205A). Módulo de 4 terminais (sem proteção) ou `18650 Battery Shield V3` (com boost) = **NO-GO** na `M360-LP`.
- **Estado dos LEDs do TP4056 + condição de iluminação:** cruzar `V_IN` e `V_bat` com LED vermelho (carregando), LED azul/verde (cheia/standby) e se a medição foi ao sol, na sombra ou sem painel.
- **Temperatura da célula:** nunca aprovar caixa fechada com 18650 exposta ao sol direto (carregar Li-ion acima de ~45 °C degrada rapidamente a célula; pino `TEMP` vem aterrado nesses módulos).
### Cálculo de autonomia da bateria 18650 e sugestão de intervalo de envio (`child 254 / V_VAR1`)

Ancorado no balanço energético real do projeto (`src/DRY/horta/nos/04noodeSolarMini/balanco_energetico.md` e `M360Config.h`):

1. **Estimativa de carga restante (`SoC`) a partir de `V_bat` em `B±` (até corte seguro `LP_VBAT_CUTOFF = 3,00 V`):**
   - `4,20 V ≈ 100 %` · `4,00 V ≈ 80 %` · `3,85 V ≈ 60 %` · `3,70 V ≈ 40 %` · `3,50 V ≈ 20 %` · `3,30 V ≈ 10 %` · `<= 3,00 V = 0 % útil`.
   - Capacidade útil padrão: `C_util = 0,80 × C_real` (base `2000 mAh` -> `1600 mAh` úteis, substituindo por `C_real` informado pelo usuário quando houver; `C_rest = C_util × SoC`).
2. **Modelo de consumo diário (`mAh/dia`) por perfil:**
   - Energia por ciclo acordado (`E_ciclo`, ~3,5–5 s entre sensores, `M360_MIN_AWAKE_MS=3000 ms` e `smartSleep` 500 ms):
     - **nRF24L01+:** `~0,028 mAh/ciclo` (~20 mA por ~5 s).
     - **RFM95W / LoRa 915 MHz:** `~0,045 mAh/ciclo` (conservador, incluindo rajada TX de ~100–120 mA).
   - Consumo em sono (`I_sono × 24 h`):
     - **LED de energia removido (padrão LP):** `~15–20 µA` (`~0,4–0,5 mAh/dia`, já somando LDO, divisor `2 MΩ / 1 MΩ` e `TP4056 + DW01`).
     - **LED de energia aceso:** `~1,8 mA` (`~43 mAh/dia`).
   - Fórmulas explícitas:
     - `consumo_dia (mAh/dia) = (1440 / intervalo_min) × E_ciclo + consumo_sono_dia`
     - `autonomia_restante_sem_sol (dias) = C_rest / consumo_dia`
     - `autonomia_cheia_sem_sol (dias) = C_util / consumo_dia`
     - *(Se ultrapassar ~180–365 dias sem sol, sinalizar que a autodescarga natural da 18650 — ~2–5 %/mês — passa a dominar.)*
3. **Regra de sugestão do intervalo de envio (`SET_INTERVAL`, `child 254 / V_VAR1`):**
   - **GO (`V_bat >= 3,70 V` e recarga solar saudável `V_IN >= 4,5 V`):**
     - **Sensores de solo (`M360-LP`, Nós 1/2):** **`15–30 min`** (padrão de fábrica `30 min` — dinâmica lenta do solo e meses de reserva sem sol).
     - **Sensores de clima (`Nó 4` SolarMini — DHT11/DS18B20):** **`5–15 min`** (`5 min` para acompanhar pico térmico; `15 min` em janela nublada).
   - **GO CONDICIONADO (`3,31 – 3,69 V`, painel sob sombra/fraco `4,1 – 4,49 V` ou LED de energia aceso):** elevar intervalo para **`30–60 min`** (solo) ou **`15–30 min`** (clima) até confirmar retorno diário a `4,1–4,2 V`.
   - **Crítico (`3,00 – 3,30 V`, MCP1700 em dropout):** modo contingência **`60 min`** + recarga/inspeção imediata do painel e diodo.
   - **NO-GO (`< 3,00 V`, `> 4,25 V`, `V_IN > 7,5 V` ou `DW01` travado):** bloquear operação em campo (`intervalo = N/A` até corrigir hardware/recarregar).
4. **Entrega obrigatória na matriz de veredito:**
   - Matriz principal `Item | Critério | Medido | Evidência | Status` (incluindo linhas de `SoC estimado`, `Intervalo sugerido (child 254)` e `Autonomia estimada sem sol`).
   - Tabela comparativa por intervalo (`5 min`, `15 min`, `30 min`, `60 min`) com `Consumo/dia (mAh)`, `Autonomia restante sem sol (dias)` e `Autonomia 100 % sem sol (dias)`, apontando a causa provável de qualquer anomalia (painel, diodo, TP4056, DW01/8205A, porta-pilha ou célula 18650) e fechando com veredito **GO / GO CONDICIONADO / NO-GO**.
