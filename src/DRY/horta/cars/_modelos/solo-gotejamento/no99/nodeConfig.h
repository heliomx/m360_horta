/*
 * nodeConfig.h — MODELO do Nó 99, perfil SOLO-GOTEJAMENTO (o padrão das propriedades
 *                sem hidroponia): 3 solenoides de gotejamento + bomba de irrigação + vazão
 *
 * Nenhuma propriedade usa este arquivo diretamente. Para uma propriedade nova, copiar
 * a pasta no99/ para cars/<UF>-<CAR>/no99/ e apontar o -I do env para a cópia. O env
 * act99_modelo_solo (cars/_modelos/platformio.ini) só existe para provar que o modelo
 * compila a cada mudança na lib ou no 99nodeReles.cpp.
 *
 * Mesma placa e mesma fiação de quadro do perfil hidroponia: as solenoides nos canais
 * 0–2 do MUX (children 31–33) e a bomba na saída do A0, a porta da bomba NFT (child 38).
 * Sem peristálticas (canais 3–6) e sem a oxigenação (A1): initSensors() deixa esses
 * relés desligados e, fora do NODE_ITEMS[], nenhum comando os alcança.
 * Sem DHT: na M360-ACT não há pino para ele (D2 é do rádio). Clima por outro nó.
 *
 * Contrato com o Node-RED: inventario.md §7.4 — child IDs, rótulos, S_* e V_*.
 * Os números (CHILD_ID_*), os pinos e o MUX_CHANNEL_OFFSET vêm de sensorDrivers.h.
 */

#pragma once

// A bomba de irrigação ocupa o child e o pino da bomba NFT do perfil hidroponia.
static const uint8_t CHILD_ID_BOMBA_IRRIG = CHILD_ID_NFT_PUMP; // 38, saída A0

// ===== RÓTULOS (na Flash) =====
// O texto é o que o Node-RED exibe — mudar aqui muda o nome no dashboard.
static const char L_SOL_1[]  PROGMEM = "Sol.Setor1";
static const char L_SOL_2[]  PROGMEM = "Sol.Setor2";
static const char L_SOL_3[]  PROGMEM = "Sol.Setor3";
static const char L_BOMBA[]  PROGMEM = "BombaIrrig";
static const char L_FLOW[]   PROGMEM = "Vazao.Irrig";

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
    // --- Bomba: pino nativo (opera junto com a solenoide do setor) ---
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
//
// A bomba precisa de prazo próprio, maior que o das solenoides: ela fica ligada
// enquanto o Node-RED percorre os setores em sequência (3 × 300 s = 900 s). Se a
// propriedade regar mais tempo seguido, aumentar aqui — senão o failsafe corta a
// bomba no meio da rega.
static uint16_t maxOnSecondsFor(uint8_t childId) {
  switch (childId) {
  case CHILD_ID_SOL_A:
  case CHILD_ID_SOL_B:
  case CHILD_ID_SOL_C:
    return 600;  // 10 min por setor
  case CHILD_ID_BOMBA_IRRIG:
    return 1200; // 20 min: três setores de 300 s com folga
  default:
    return 0;
  }
}
