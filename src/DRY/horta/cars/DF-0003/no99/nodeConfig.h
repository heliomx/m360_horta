/*
 * nodeConfig.h — Propriedade DF/0003 "Horta Daí" (LoRa), Nó 99 na M360-ACT,
 *                perfil SOLO-GOTEJAMENTO: 4 solenoides (um setor/canteiro cada) + vazão
 *
 * Partiu do modelo cars/_modelos/solo-gotejamento/no99/, com duas diferenças:
 *   - um 4º setor, no canal 3 do MUX (child 34 — na hidroponia é a Peristáltica A);
 *   - sem bomba: a água chega pressurizada, então o A0 (child 38) não entra.
 * Os relés fora do NODE_ITEMS[] (canais 4–6, A0, A1) ficam desligados pelo
 * initSensors() e nenhum comando os alcança.
 *
 * Contrato com o Node-RED: inventario.md §7.5. O perfil é deduzido dos children
 * apresentados (inventario.md §8.0): sem o 39 e com solenoides → solo-gotejamento.
 * Os números (CHILD_ID_*), os pinos e o MUX_CHANNEL_OFFSET vêm de sensorDrivers.h.
 */

#pragma once

// O 4º setor ocupa o canal 3 do MUX, o child da Peristáltica A no perfil hidroponia.
static const uint8_t CHILD_ID_SOL_D = CHILD_ID_PERIST_A; // 34, canal MUX 3

// ===== RÓTULOS (na Flash) =====
// O texto é o que o Node-RED exibe — mudar aqui muda o nome no dashboard.
static const char L_SOL_1[] PROGMEM = "Sol.Setor1";
static const char L_SOL_2[] PROGMEM = "Sol.Setor2";
static const char L_SOL_3[] PROGMEM = "Sol.Setor3";
static const char L_SOL_4[] PROGMEM = "Sol.Setor4";
static const char L_FLOW[]  PROGMEM = "Vazao.Irrig";

// ===== DEFINIÇÃO DOS ITENS DO NÓ =====
// Colunas: childId | kind | presentType | valueType | pin | intMin | smp |
// label | wakeOnRadio | flags
static const M360::M360ItemDef NODE_ITEMS[] = {
    // --- Solenoides: canais MUX (1 ativo por vez — ligar um setor desliga o anterior) ---
    {CHILD_ID_SOL_A, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 0, 0, 1, M360_LABEL(L_SOL_1), false, 0},
    {CHILD_ID_SOL_B, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 1, 0, 1, M360_LABEL(L_SOL_2), false, 0},
    {CHILD_ID_SOL_C, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 2, 0, 1, M360_LABEL(L_SOL_3), false, 0},
    {CHILD_ID_SOL_D, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 3, 0, 1, M360_LABEL(L_SOL_4), false, 0},
    // --- Vazão de irrigação (YF-S201 em D3/INT1) ---
    // pin = -1: a leitura é despachada por childId em readItem() de 99nodeReles.cpp.
    {CHILD_ID_FLOW, M360::M360_SENSOR, S_WATER, V_FLOW, -1, 0, 1,
     M360_LABEL(L_FLOW), false, 0},
};

// ===== TEMPO MÁXIMO LIGADO (FAILSAFE) =====
// Segundos até o nó desligar sozinho um atuador ligado; 0 = sem limite.
// O mecanismo e o porquê estão em 99nodeReles.cpp (armFailsafe()). O prazo conta
// do PRIMEIRO ON contínuo: um ON repetido não rearma.
static uint16_t maxOnSecondsFor(uint8_t childId) {
  switch (childId) {
  case CHILD_ID_SOL_A:
  case CHILD_ID_SOL_B:
  case CHILD_ID_SOL_C:
  case CHILD_ID_SOL_D:
    return 600;  // 10 min por setor
  default:
    return 0;
  }
}
