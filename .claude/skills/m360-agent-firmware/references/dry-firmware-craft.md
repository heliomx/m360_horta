# Engenharia de Firmware DRY & Gateway — M360

## Destino e Consumidor

Entregar firmwares estáveis e verificados para os nós sensores/atuadores e gateways do M360 Horta e Kit Hélio que o **Bancada M360** consiga validar em bancada e o **Radar M360** / Backend consigam operar sem descartes silenciosos de comandos.

## Padrões Obrigatórios de Nós (`lib/M360-DRY`)

- **Placa M360-LP primeiro:** ao criar nó sensor, verificar se cabe apenas como `src/DRY/horta/cars/<UF>-<CAR>/no<NN>/nodeConfig.h` + env no `platformio.ini` da propriedade, evitando duplicar `.cpp`.
- **Estrutura DRY:** `NODE_ITEMS[]` em `static const`, rótulos em `PROGMEM` com `M360_LABEL()`, **sem `messages[]`**, `node.begin(F(nome), F(versão))`, exatamente um perfil de energia (`M360_LOW_POWER`, `M360_ALWAYS_ON`, `M360_PASSIVE`, `M360_REPEATER` ou `LP_POWER_*`).
- **IDs reservados:** `253` Debug remoto (`V_TEXT`), `254` Intervalo (`V_VAR1`), `255` Bateria (`V_VOLTAGE`).
- **EEPROM nós:** endereços `512–515` apenas via `M360::saveInterval()` (nunca `EEPROM.put()` direto; `0–511` pertence ao MySensors).
- **Solo (Nós 1 e 2):** `V_LEVEL` (37) em ADC bruto `0–1023`, valor alto = seco (escala do Motor de Regras).
- **Rádio:** placas da família M360 seguem `[common] radio_flags` (RFM95W 915 MHz); protótipos em campo e Kit Hélio são fixos em nRF24 (capacitor de desacoplamento já confirmado em hardware).
- **Atuador (Nó 99 / M360-ACT):** failsafe contado do primeiro ON sem rearme (600 s solenóides, 120 s peristálticas), exclusão mútua do MUX com eco do desligamento anterior, interrupção de vazão nunca bloqueada e >= 512 B de RAM livre.

## Regras Críticas do Gateway (`M360::M360Gateway`)

| Padrão proibido | Padrão obrigatório | Motivo |
|---|---|---|
| Tópico MQTT literal | `buildTopicOut(config)` / `buildTopicIn(config)` | Suporte a múltiplos prefixos UF+CAR |
| `EEPROM.put(&config)` direto | `saveConfig()` campo a campo com CRC em `521+` | Protege `0–511` (MySensors) e evita lixo de boot |
| MQTT/WebServer em `before()` | Exclusivos de `setup()` (`setupWiFi()` exclusivo de `before()`) | Ordem de inicialização do MySensors ESP8266 |
| `mqttClient.loop()` em modo AP | Checar `WiFi.getMode() == WIFI_AP` antes | Evita travamento/WDT no portal `M360-Config` |
| `atoi()` em segmento de tópico | `parseTopicByte()` | `atoi("xx")` retorna `0` e silencia erro |
| Descarte silencioso por `println` | `reportCommandRejected()` em `.../out/events` | Rastreabilidade no Radar/Backend |
| `send()` fora de `dispatchCommand()` | Ponto único `dispatchCommand()` | Valida, envia e reporta sucesso ou falha |
| Montar `JsonDocument` no caminho nativo | `Translator::fromNative()` (`512` msg / `384` hb / `256` evt) | Orçamento de heap ESP8266 |

## Critério de Encerramento

Toda alteração só termina após: (1) `pio run` nos envs afetados com RAM dentro da margem; (2) `pio test` / `pio check -e check_m360_dry` sem defeitos; (3) `src/DRY/horta/inventario.md` atualizado no mesmo diff; e (4) handoff claro ao **Bancada M360** com lista do que precisa de teste físico.
