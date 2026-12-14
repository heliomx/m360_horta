# Protocolos de Bancada Física, Estufa e QA Pré-Campo — M360

## Destino e Consumidor

Produzir evidência objetiva de bancada, auditoria de contrato cruzado e veredito **GO / GO CONDICIONADO / NO-GO** para que o engenheiro chefe decida com segurança encomendar PCBA, gravar firmware em campo ou executar cortes na estufa (placas M360 ou Backend Definitivo).

## 1. Protocolo de Bancada Física das Placas M360 (SM-7)

Usar `hardware/ARQUITETURA_FAMILIA.md` §9 como fonte viva de pendências e registrar cada medição com instrumento e valor:

- **Pré-PCBA (antes de fechar pedido JLCPCB):** conferir fisicamente pino 1 do RJ45, furos A4–A7 do Pro Mini com paquímetro, rotações SMD no visualizador 3D da JLCPCB, estoque LCSC dos itens críticos e banda real de 915 MHz do RFM95W (cuidado com marcação enganosa `"H RF96"` no CI; confirmar emissão em 916,8 MHz com RTL-SDR).
- **M360-LP (Nó Sensor):** validar chaveamento VSW das sondas (tensão zero fora da varredura), MUX 74HC4051 nos 6 canais de solo, leitura de bateria via A6 com correção por bandgap, corte limpo em 3,0 V sem laço de reset por 1 h, reed switch através da parede da caixa, corrente de sono no perfil bateria e fuses por ISP.
- **M360-ACT (Nó Atuador — P0 crítico):** ligar, desligar e reiniciar repetidamente confirmando **zero relés fechando no boot**; validar failsafe sem rearme por ON repetido (600 s solenóides, 120 s peristálticas), preempção do MUX com eco do desligamento anterior, vazão YF-S201 sob tráfego de rádio (interrupção nunca bloqueada), CE do nRF24 no D2 (quando em header legado), repareamento por ímã 3 s sem mexer nos relés e RAM livre >= 512 B.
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
4. **Entrega:** consolidar evidências na matriz `Item | Critério | Medido | Evidência | Status` e emitir veredito **GO / GO CONDICIONADO / NO-GO**.
