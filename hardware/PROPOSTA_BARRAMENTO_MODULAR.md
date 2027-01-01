# Barramento modular de 10 pinos — LP v2 e ACT v2

**Status:** proposta para versão futura. Não altera as placas nem as instalações atuais.
**Data:** 2027-01-01
**Base:** `heliomx/m360_horta`, commit de 2026-12-19 (firmware `nos/lp/` e `nos/99nodeReles/`, `hardware/ARQUITETURA_FAMILIA.md`).
**Não verificado:** nada foi compilado, simulado ou montado. Consumo de flash e RAM ainda precisa ser medido.

## 1. Ideia

A placa-base mantém MCU, rádio e alimentação. Cada sensor ou grupo de relés vira um módulo pequeno, com o próprio condicionamento (pull-up, RC, TVS) e o borne do cabo de campo.

**O que não muda**

- Pro Mini 3,3 V / 8 MHz. ESP32 em nó de campo é *non-goal* no PRD.
- Mezanino M360-RF e os pinos do rádio.
- Child IDs, rótulos e contrato com o Node-RED. Só muda o campo `pin` dos itens.
- Configuração por nó em `nodeConfig.h`, sem detecção automática de módulo.

## 2. Conector

A ordem segue a do AX22 (Genesis).

| Pino | Sinal | LP v2 | ACT v2 |
|---:|---|---|---|
| 1 | GND | GND | GND |
| 2 | 3V3 | VSW (chaveado) | 3,3 V permanente |
| 3 | IO1 | analógico | analógico/digital ou REL_EN |
| 4 | IO2 | digital | digital ou INT |
| 5 | IO3 | analógico ou digital | digital |
| 6 | MOSI | não ligado | não ligado |
| 7 | MISO | não ligado: **chave mecânica** | idem |
| 8 | SCK | não ligado | não ligado |
| 9 | SDA | SDA | SDA |
| 10 | SCL | SCL | SCL |

**Decisões**

- **SPI fora do conector.** O SPI é do rádio. Um módulo com defeito ou um cabo longo derrubaria a comunicação do nó.
- **5 V fora do conector.** Módulo que precisa de 5 V (relé, YF-S201) recebe por borne próprio. Nenhum sinal de 5 V volta para a base.
- **Formato 1×10, não 2×5.** O mezanino de rádio já usa 2×5 com outra pinagem, e uma troca poria alimentação em pino de sinal.
- **Chave no pino 7:** cortar o pino no módulo e tampar o furo na base. Girado 180°, o pino 4 do módulo cai no furo tampado e não entra.
- **Fixação:** dois parafusos por módulo. O conector não deve segurar o módulo nem o cabo.
- **Compatibilidade com módulos Axiometa:** não prometida. Falta confirmar conector, passo e furação deles.

## 3. LP v2

Quatro portas iguais: qualquer módulo de sensor em qualquer porta.

### 3.1 Como caber nos pinos

O 74HC4051 atual leva oito canais analógicos ao A0. A proposta acrescenta **um segundo 74HC4051**, com as mesmas linhas S0–S2, levando os sinais digitais ao A1.

| Canal (S0–S2) | 4051 analógico → A0 | 4051 digital → A1 |
|---|---|---|
| 0–3 | IO1 das portas 1–4 | IO2 das portas 1–4 |
| 4–7 | IO3 das portas 1–4 | IO3 das portas 1–4 |

O IO3 chega aos dois CIs. Não há conflito: ao ler o A0, o A1 fica em `INPUT` sem pull-up, e vice-versa. Por isso **o RC de 1 kΩ / 100 nF sai da base e vai para o módulo de solo**; na base ele impediria DHT e 1-Wire no IO3.

### 3.2 Pinos

| Pino | LP atual | LP v2 |
|---|---|---|
| D2, D8–D13 | rádio | igual |
| D3 | reed | igual |
| D4 | VSW | igual |
| D5–D7 | S0–S2 | igual, para os dois 4051 |
| A0 | solo (4051) | igual |
| A1 | 1-Wire | comum digital (4051 nº 2) |
| A2 | DHT | **livre** |
| A3 | livre | livre |
| A4 / A5 | SDA / SCL | igual, comuns às quatro portas |
| A6 / A7 | bateria / semente | igual |

### 3.3 Limites

- O VSW sai do MCP1700 (250 mA), que também alimenta o rádio (pico de 87–120 mA). Reservar no máximo cerca de 100 mA para a soma dos módulos.
- **Sem relé na LP.**
- Continua valendo: com o VSW desligado, nenhum pino ligado ao campo fica em HIGH.

### 3.4 Conferência com as configurações atuais

- **DF/0002, Nó 1:** seis sondas em três módulos SOLO-2, um por estaca. Sobra uma porta.
- **DF/0003 (Horta Daí), Nó 1:** sete sondas + DHT11 + DS18B20. Seis sondas em três SOLO-2; a sétima (Set1_10cm), o DHT11 e o DS18B20 no CLIMA. Cabe, mas **ocupa as quatro portas**: a oitava sonda, que hoje tem canal reservado, não caberia junto do CLIMA.

## 4. ACT v2

O obstáculo é o I2C: hoje o A4 é o reed e o A5 é o /OE do 74HCT244. Mover os relés para um expansor I2C no módulo libera D4–D8, A0 e A1 e dispensa o 74HCT244 e o CD74HC4067.

### 4.1 Pinos

| Pino | ACT atual | ACT v2 |
|---|---|---|
| D2, A2, A3, D10–D13 | rádio | igual |
| D3 | vazão (INT1) | porta 1, IO3 (INT1) |
| D4 | S0 | porta 1, IO2 |
| D5 | S1 | porta 2, IO2 |
| D6 | S2 | porta 2, IO3 |
| D7 | S3 | REL_EN: IO1 das portas 3 e 4 |
| D8 | SIG | reed |
| D9 | livre | INT: IO2 das portas 3 e 4 (opcional) |
| A0 | bomba NFT | porta 1, IO1 |
| A1 | bomba Oxi | porta 2, IO1 |
| A4 | reed | SDA |
| A5 | /OE | SCL |
| A6 / A7 | analógico / semente | livre / semente |

- **Portas 1 e 2:** sensores. A vazão só funciona na porta 1, por causa da interrupção.
- **Portas 3 e 4:** relés e outros módulos I2C.
- Aqui as portas **não** são todas equivalentes. Diferenciar por cor e serigrafia, e pôr 1 kΩ em série nos IO da base contra encaixe na porta errada.

### 4.2 Módulo RELÉ-8

- **TCA9538** em 3,3 V, oito saídas, endereço por dois jumpers (até quatro módulos).
- Cada saída aciona um N-MOSFET de gate lógico, com **pull-down de 100 kΩ no gate**. O dreno aberto puxa a entrada dos módulos de relé atuais, ativos em LOW.
- O 5 V do quadro alimenta só o opto e as bobinas, no lado dos bornes.
- **REL_EN vai ao /RESET do TCA9538, com pull-down de 10 kΩ.** Em boot, reset, gravação ou módulo solto, as saídas viram entradas, os gates caem e os relés desligam. Cumpre o papel que hoje é do /OE.

**Riscos novos, a tratar antes da placa**

1. **O expansor guarda o último estado.** Se o MCU travar sem reiniciar, o relé continua ligado. Habilitar o watchdog do AVR e confirmar que o bootloader dos clones o suporta.
2. **I2C travado.** Usar `Wire.setWireTimeout()`. Se uma escrita falhar, baixar o REL_EN, desligar tudo e reportar `V_STATUS = 0`.
3. **Exclusividade dos canais.** Hoje o MUX garante por hardware um só canal ligado. No expansor isso passa a depender do firmware: manter a preempção de `writeNodeItem()` ou dimensionar a fonte para todas as cargas.
4. **Ruído de contatores.** I2C só dentro do quadro, com fiação curta. Testar com a bomba comutando.

## 5. Módulos

| Módulo | Sinais | Conteúdo | LP | ACT |
|---|---|---|---|---|
| SOLO-2 | IO1, IO3 | 2 sondas; pull-up 10 kΩ (não montar com capacitiva), RC 1 kΩ / 100 nF, TVS | 1–4 | Não |
| CLIMA | IO1, IO2, IO3 | DHT11/22 no IO2 (10 kΩ), DS18B20 no IO3 (4,7 kΩ), 100 Ω em série, TVS; entrada opcional para 1 sonda no IO1 (RC; pull-up 10 kΩ só para resistiva) | 1–4 | 2 |
| VAZÃO | IO3 | YF-S201, borne de 5 V, 10 kΩ + BAT54WS + 100 kΩ + 1 nF, como hoje | Não | 1 |
| RELÉ-8 | IO1, I2C | TCA9538 + 8 N-MOSFET | Não | 3–4 |

Na ACT o 3,3 V é permanente, então a sonda de solo deve ser **capacitiva**: a resistiva oxida sob tensão contínua. Com VAZÃO na porta 1 e CLIMA (com a sonda capacitiva) na porta 2, a ACT v2 atende ao pedido pendente "Solo + DHT na J5 da ACT" (§9 da arquitetura).

## 6. Firmware

**LP**

- `lpPins.h`: códigos por porta, por exemplo `LP_SRC_PORT_A(porta, io)` e `LP_SRC_PORT_D(porta, io)`.
- `soilMux.cpp` vira `portMux.cpp`, com uma função única de seleção para os dois 4051.
- `dht.cpp` e `onewire.cpp`: ambos no A1, selecionando a porta antes de cada leitura. O canal não pode mudar durante a transação.
- Hoje só o primeiro DS18B20 é lido (`getTempCByIndex(0)`). Vários sensores exigem endereço por child.

**ACT**

- `sensorDrivers.*`: nova variante `NODE99_BOARD_ACT2`. `writeNodeItem()` passa a escrever no TCA9538.
- Ordem no boot: REL_EN em LOW → iniciar I2C → REL_EN em HIGH (pinos ainda são entradas, relés desligados) → zerar o registrador de saída → só então configurar os pinos como saída. O registrador de saída acorda em 1, que aqui é "ligado": inverter os dois últimos passos ligaria todos os relés. Repetir a sequência depois de cada queda do REL_EN.
- Failsafe, intertravamento bomba × válvula e eco de preempção continuam iguais.
- Medir flash e RAM com `Wire` + DHT + assinatura MySensors antes de fechar o esquemático.

## 7. Ordem de trabalho

1. Concluir os testes de bancada das placas atuais (§9 da arquitetura).
2. Protoboard da LP: segundo 74HC4051 com DHT11 e DS18B20 em 3,3 V, com o cabo real.
3. Protoboard da ACT: TCA9538 + MOSFET + relé atual. Testar reset, I2C desconectado e bomba comutando.
4. Medir flash e RAM das duas variantes.
5. Fechar conector, furação e tamanho do módulo.
6. Esquemático e placa da LP v2 com SOLO-2 e CLIMA.
7. ACT v2 com RELÉ-8, depois da LP validada em campo.

## 8. Decisões em aberto

- Número de portas da LP: quatro cabem nos pinos, mas falta conferir o espaço na placa de 86 × 62 mm. O DF/0003 já ocupa as quatro; para ter folga seria preciso uma quinta porta ou um módulo de sondas por I2C (ADC).
- Cabo de campo: borne ou RJ45 em cada módulo.
- Sonda de solo padrão: resistiva ou capacitiva.
- Aceitar ou não a exclusividade dos canais só por firmware.
