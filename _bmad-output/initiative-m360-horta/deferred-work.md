## Deferred from: code review of story 2-1 (2026-04-02)
- Calibração de Solo Linear em Sensor Não-Linear [sensorDrivers.cpp:132]. O uso de map(1023, 300, 0, 100) assume linearidade em sensores que são notavelmente não-lineares.

## Deferred from: code review (2026-06-17)
- Uso de delays bloqueantes (delay()) no loop principal [sensores.cpp:50, 85]. O uso de delay() bloqueia a CPU do microcontrolador e impede o processamento de outras tarefas de background se esse código for transposto para nós MySensors de produção.

## Deferred from: code review of flows.json, aba ACK Handling (2026-12-14)
- Sincronizador recebe command/type como string? [flows.json, Sincronizador ACK / Timeout, `isRelayCmd` com `===`]. Se algum emissor (abas Solenóides/Bombas) mandar "1"/"2" como string, o comando de relé cai no bypass sem ACK nem retry. Não verificado: conferir os tipos que os emissores montam. Severidade se real: medium.
- GET /api/mqtt-log/export sem autenticação e CSV sem neutralizar fórmula (=, +, -, @) [flows.json, Formata CSV de Log]. Não verificado: depende de httpNodeAuth no settings.js do servidor. Severidade se real: medium.
- Feedback do Sincronizador não chega à aba Irrigação [flows.json, Feedback ACK / Status (Link Out)]. Não verificado se a aba Irrigação precisa desse retorno.
