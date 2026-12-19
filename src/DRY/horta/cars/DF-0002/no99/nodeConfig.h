/*
 * nodeConfig.h — Propriedade DF/0002 (LoRa), Nó 99 na M360-ACT,
 *                perfil SOLO-GOTEJAMENTO: 1 solenoide + bomba de irrigação + vazão
 *
 * Incluído só por 99nodeReles.cpp, via -Isrc/DRY/horta/cars/DF-0002/no99
 * (env act99_0002_lora). Até 2026-12-18 era a cópia do perfil hidroponia do
 * DF/0001. Partiu do modelo cars/_modelos/solo-gotejamento/no99/, com duas diferenças:
 *   - um setor só, no canal 0 do MUX (child 31);
 *   - bomba (child 38, desde 2026-12-19) intertravada com a válvula: o nó só liga a
 *     bomba para regar este setor, e sem a válvula aberta a água pode não ter saída.
 * O relé da bomba (A0, porta J4) comanda a bobina do contator do quadro existente, não
 * o motor. A mesma bomba atende outros setores, fora do M360: para eles o agricultor usa
 * a chave manual do quadro, que não passa pelo nó (sem intertravamento, sem failsafe).
 * Os relés fora do NODE_ITEMS[] (canais 1–6, A1) ficam desligados pelo
 * initSensors() e nenhum comando os alcança.
 *
 * Contrato com o Node-RED: inventario.md §7.6. O perfil é deduzido dos children
 * apresentados (inventario.md §8.0): sem o 39 e com solenoide → solo-gotejamento.
 * Os números (CHILD_ID_*), os pinos e o MUX_CHANNEL_OFFSET vêm de sensorDrivers.h.
 */

#pragma once

// A bomba de irrigação ocupa o child e o pino da bomba NFT do perfil hidroponia.
static const uint8_t CHILD_ID_BOMBA_IRRIG = CHILD_ID_NFT_PUMP; // 38, saída A0

// Bomba ligada implica válvula aberta — ver applyPumpInterlock() em 99nodeReles.cpp.
#define NODE99_PUMP_NEEDS_VALVE
#define CHILD_ID_PUMP_INTERLOCK   CHILD_ID_BOMBA_IRRIG
#define CHILD_ID_VALVE_INTERLOCK  CHILD_ID_SOL_A

// ===== RÓTULOS (na Flash) =====
// O texto é o que o Node-RED exibe — mudar aqui muda o nome no dashboard.
static const char L_SOL_1[] PROGMEM = "Sol.Setor1";
static const char L_BOMBA[] PROGMEM = "BombaIrrig";
static const char L_FLOW[]  PROGMEM = "Vazao.Irrig";

// ===== DEFINIÇÃO DOS ITENS DO NÓ =====
// Colunas: childId | kind | presentType | valueType | pin | intMin | smp |
// label | wakeOnRadio | flags
static const M360::M360ItemDef NODE_ITEMS[] = {
    // --- Solenoide: canal 0 do MUX ---
    {CHILD_ID_SOL_A, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 0, 0, 1, M360_LABEL(L_SOL_1), false, 0},
    // --- Bomba: pino nativo (opera junto com a solenoide) ---
    {CHILD_ID_BOMBA_IRRIG, M360::M360_ACTUATOR, S_BINARY, V_STATUS, PIN_NFT_PUMP,
     0, 1, M360_LABEL(L_BOMBA), false, 0},
    // --- Vazão de irrigação (YF-S201 em D3/INT1) ---
    // pin = -1: a leitura é despachada por childId em readItem() de 99nodeReles.cpp.
    {CHILD_ID_FLOW, M360::M360_SENSOR, S_WATER, V_FLOW, -1, 0, 1,
     M360_LABEL(L_FLOW), false, 0},
};

// ===== TEMPO MÁXIMO LIGADO (FAILSAFE) =====
// Segundos até o nó desligar sozinho um atuador ligado; 0 = sem limite.
// O mecanismo e o porquê estão em 99nodeReles.cpp (armFailsafe()). O prazo conta
// do PRIMEIRO ON contínuo: um ON repetido não rearma.
// O prazo da válvula também encerra a bomba, pelo intertravamento.
static uint16_t maxOnSecondsFor(uint8_t childId) {
  switch (childId) {
  case CHILD_ID_SOL_A:
  case CHILD_ID_BOMBA_IRRIG:
    return 600;  // 10 min
  default:
    return 0;
  }
}
