/*
 * nodeConfig.h — Propriedade DF/0002 (LoRa), Nó 99: perfil HIDROPONIA
 *                (gotejamento + NFT + peristálticas)
 *
 * Incluído só por 99nodeReles.cpp, via -Isrc/DRY/horta/cars/DF-0002/no99
 * (env act99_0002_lora). Cópia própria desta propriedade: começou igual à do
 * DF/0001 e pode divergir dela sem afetar a estufa. O firmware do nó é um só; o que muda entre
 * propriedades é este arquivo: quais children existem, com que rótulo e com
 * que tempo máximo ligado (failsafe).
 *
 * Contrato com o Node-RED: inventario.md §7 — child IDs, rótulos, S_* e V_*.
 * Os números (CHILD_ID_*), os pinos e o MUX_CHANNEL_OFFSET vêm de sensorDrivers.h.
 */

#pragma once

// ===== RÓTULOS (na Flash) =====
// `label` é const __FlashStringHelper*: um literal "..." direto no NODE_ITEMS[]
// não compila. M360_LABEL() só aceita arrays PROGMEM. O texto é o que o
// Node-RED exibe (inventario.md §7) — mudar aqui muda o nome no dashboard.
static const char L_SOL_A[]    PROGMEM = "Sol.CanteiroA";
static const char L_SOL_B[]    PROGMEM = "Sol.CanteiroB";
static const char L_SOL_C[]    PROGMEM = "Sol.CanteiroC";
static const char L_PERIST_A[] PROGMEM = "Perist.SuplA";
static const char L_PERIST_B[] PROGMEM = "Perist.SuplB";
static const char L_PH_PLUS[]  PROGMEM = "Perist.pH+";
static const char L_PH_MINUS[] PROGMEM = "Perist.pH-";
static const char L_NFT_PUMP[] PROGMEM = "BombaNFT";
static const char L_NFT_OXI[]  PROGMEM = "BombaOxi";
#ifndef NODE99_BOARD_ACT
static const char L_DHT_TEMP[] PROGMEM = "Temperatura do Ar";
static const char L_DHT_HUM[]  PROGMEM = "Umidade do Ar";
#endif
static const char L_FLOW[]     PROGMEM = "Vazao.Irrig";

// ===== DEFINIÇÃO DOS ITENS DO NÓ =====
// Colunas: childId | kind | presentType | valueType | pin | intMin | smp |
// label | wakeOnRadio | flags
//
// Pinos MUX usam encoding virtual: pin = MUX_CHANNEL_OFFSET + canal
// (ex.: canal 4 → pin 104). Ver sensorDrivers.h para detalhes.
static const M360::M360ItemDef NODE_ITEMS[] = {
    // --- Canais MUX (concorrência restrita: 1 ativo por vez) ---
    {CHILD_ID_SOL_A, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 0, 0, 1, M360_LABEL(L_SOL_A), false, 0},
    {CHILD_ID_SOL_B, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 1, 0, 1, M360_LABEL(L_SOL_B), false, 0},
    {CHILD_ID_SOL_C, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 2, 0, 1, M360_LABEL(L_SOL_C), false, 0},
    {CHILD_ID_PERIST_A, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 3, 0, 1, M360_LABEL(L_PERIST_A), false, 0},
    {CHILD_ID_PERIST_B, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 4, 0, 1, M360_LABEL(L_PERIST_B), false, 0},
    {CHILD_ID_PH_PLUS, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 5, 0, 1, M360_LABEL(L_PH_PLUS), false, 0},
    {CHILD_ID_PH_MINUS, M360::M360_ACTUATOR, S_BINARY, V_STATUS,
     MUX_CHANNEL_OFFSET + 6, 0, 1, M360_LABEL(L_PH_MINUS), false, 0},
    // --- Pinos Nativos (concorrência livre com MUX e entre si) ---
    {CHILD_ID_NFT_PUMP, M360::M360_ACTUATOR, S_BINARY, V_STATUS, PIN_NFT_PUMP,
     0, 1, M360_LABEL(L_NFT_PUMP), false, 0},
    {CHILD_ID_NFT_OXI, M360::M360_ACTUATOR, S_BINARY, V_STATUS, PIN_NFT_OXI, 0,
     1, M360_LABEL(L_NFT_OXI), false, 0},
#ifndef NODE99_BOARD_ACT
    // --- Sensores Nativos (DHT11 - Concorrência livre) — só no Nano ---
    {CHILD_ID_DHT_TEMP, M360::M360_SENSOR, S_TEMP, V_TEMP, PIN_DHT, 0, 1,
     M360_LABEL(L_DHT_TEMP), false, 0},
    {CHILD_ID_DHT_HUM, M360::M360_SENSOR, S_HUM, V_HUM, PIN_DHT, 0, 1,
     M360_LABEL(L_DHT_HUM), false, 0},
#endif
    // --- Vazão de irrigação (YF-S201 em D3/INT1) ---
    // pin = -1: a leitura não passa por readNodeItem(), é despachada por
    // childId em readItem() de 99nodeReles.cpp.
    {CHILD_ID_FLOW, M360::M360_SENSOR, S_WATER, V_FLOW, -1, 0, 1,
     M360_LABEL(L_FLOW), false, 0},
};

// ===== TEMPO MÁXIMO LIGADO (FAILSAFE) =====
// Segundos até o nó desligar sozinho um atuador ligado; 0 = sem limite.
// O mecanismo e o porquê estão em 99nodeReles.cpp (armFailsafe()). Todo
// atuador que não seja de regime contínuo precisa de um prazo aqui.
//
// As bombas NFT (38/39) operam em regime contínuo por projeto: um timeout
// nelas interromperia a circulação da hidroponia.
static uint16_t maxOnSecondsFor(uint8_t childId) {
  switch (childId) {
  case CHILD_ID_SOL_A:
  case CHILD_ID_SOL_B:
  case CHILD_ID_SOL_C:
    return 600; // 10 min — a irrigação real usa no máximo 300 s (cron do A)
  case CHILD_ID_PERIST_A:
  case CHILD_ID_PERIST_B:
  case CHILD_ID_PH_PLUS:
  case CHILD_ID_PH_MINUS:
    return 120; // 2 min — dosagem de suplemento/pH é sempre curta
  default:
    return 0; // bombas NFT (38/39): regime contínuo, sem prazo
  }
}
