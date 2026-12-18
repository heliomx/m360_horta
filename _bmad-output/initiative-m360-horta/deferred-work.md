## Deferred from: code review of story 2-1 (2026-04-02)
- Calibração de Solo Linear em Sensor Não-Linear [sensorDrivers.cpp:132]. O uso de map(1023, 300, 0, 100) assume linearidade em sensores que são notavelmente não-lineares.

## Deferred from: code review (2026-06-17)
- Uso de delays bloqueantes (delay()) no loop principal [sensores.cpp:50, 85]. O uso de delay() bloqueia a CPU do microcontrolador e impede o processamento de outras tarefas de background se esse código for transposto para nós MySensors de produção.

## Deferred from: code review of flows.json, aba ACK Handling (2026-12-14)
- Sincronizador recebe command/type como string? [flows.json, Sincronizador ACK / Timeout, `isRelayCmd` com `===`]. Se algum emissor (abas Solenóides/Bombas) mandar "1"/"2" como string, o comando de relé cai no bypass sem ACK nem retry. Não verificado: conferir os tipos que os emissores montam. Severidade se real: medium.
- GET /api/mqtt-log/export sem autenticação e CSV sem neutralizar fórmula (=, +, -, @) [flows.json, Formata CSV de Log]. Não verificado: depende de httpNodeAuth no settings.js do servidor. Severidade se real: medium.
- Feedback do Sincronizador não chega à aba Irrigação [flows.json, Feedback ACK / Status (Link Out)]. Não verificado se a aba Irrigação precisa desse retorno.

## Deferred from: bench test M360-ACT Nó 99, J3 RELES-A (2026-12-16) — para Firmware M360
- Reed sem tolerância a aberturas curtas [99nodeReles.cpp:258-269, `checkReedRejoin()`]. Uma única leitura HIGH zera a contagem de 3 s; com o ímã segurado na mão disparou 1 de 4 vezes, com o ímã apoiado 2 de 2. Sugestão: tolerar algumas leituras abertas ou somar o tempo fechado. Não P0. Evidência: `bench-test-report-act99-j3-reles-a/evidencias/reed*.stdout`, `cap_reed3.log`.
- Child 255 na M360-ACT (fonte fixa) informa porcentagem de bateria [99nodeReles, envio de V_VOLTAGE + I_BATTERY_LEVEL]. Mediu `3.4 V / 29 %` com 5 V no J1; o Node-RED pode gerar alerta falso de bateria fraca. Sugestão: não enviar nível de bateria quando `NODE99_BOARD_ACT` com fonte fixa. Não P0. Evidência: `evidencias/relay_test.log` 17:25:36.
