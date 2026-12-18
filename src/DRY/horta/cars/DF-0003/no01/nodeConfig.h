/*
 * nodeConfig.h — Propriedade DF/0003 "Horta Daí" (LoRa), Nó 1 na M360-LP:
 *                solo dos 4 setores de gotejamento (7 sondas), DHT11 e DS18B20,
 *                bateria 3,7 V + painel solar
 *
 * Incluído por lpNode.cpp e pelos drivers via -Isrc/DRY/horta/cars/DF-0003/no01
 * (env lp01_0003_lora). Contrato com o Node-RED: inventario.md §4.1 — child IDs e rótulos.
 *
 * Sondas por setor (o setor é a solenoide do Nó 99 que rega aquele canteiro):
 *   setor 1: só 10 cm           setores 2, 3 e 4: par 10 cm + 30 cm
 * Porta J1 SOLO (ARQUITETURA_FAMILIA.md §7): cada estaca tem um par de canais
 * (ch0/ch1, ch2/ch3, ch4/ch5), então cada par de setor fica numa estaca. A sonda
 * única do setor 1 sai pela J2 (ch6); o ch7 fica de reserva.
 */

#pragma once

#define LP_NODE_NAME     "LP-Setores"
#define LP_NODE_VERSION  "1.0.0"

// ===== ALIMENTAÇÃO (exatamente uma) =====
// #define LP_POWER_FIXED_5V 1   // 5 V em J_VIN → M360_ALWAYS_ON
#define LP_POWER_BATTERY 1       // TP4056+DW01 em J_VIN → M360_LOW_POWER + bateria pelo A6

// ===== DRIVERS COMPILADOS =====
#define LP_HAS_SOIL     1
#define LP_HAS_DHT      1        // DHT11 em A2 (LP_DHT_TYPE padrão)
#define LP_HAS_ONEWIRE  1        // DS18B20 em A1

// ===== ITENS (só dentro de lpNode.cpp estes símbolos existem) =====
#ifdef LP_NODE_ITEMS_SCOPE
static const char L_S1_10[] PROGMEM = "Set1_10cm";
static const char L_S2_10[] PROGMEM = "Set2_10cm";
static const char L_S2_30[] PROGMEM = "Set2_30cm";
static const char L_S3_10[] PROGMEM = "Set3_10cm";
static const char L_S3_30[] PROGMEM = "Set3_30cm";
static const char L_S4_10[] PROGMEM = "Set4_10cm";
static const char L_S4_30[] PROGMEM = "Set4_30cm";
static const char L_T_SOLO[] PROGMEM = "T.Solo";
static const char L_T_AR[]   PROGMEM = "T.Ar";
static const char L_UR_AR[]  PROGMEM = "UR.Ar";

// childId | kind | S_* | V_* | pin = fonte LP_SRC_* | intervalMin | samples | label | wakeOnRadio | flags
static const M360::M360ItemDef NODE_ITEMS[] = {
	// Solo: V_LEVEL em ADC bruto 0–1023, alto = seco (inventario.md §9)
	{ 1,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(6),  0, 1, M360_LABEL(L_S1_10),  false, 0 },
	{ 2,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(0),  0, 1, M360_LABEL(L_S2_10),  false, 0 },
	{ 3,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(1),  0, 1, M360_LABEL(L_S2_30),  false, 0 },
	{ 4,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(2),  0, 1, M360_LABEL(L_S3_10),  false, 0 },
	{ 5,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(3),  0, 1, M360_LABEL(L_S3_30),  false, 0 },
	{ 6,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(4),  0, 1, M360_LABEL(L_S4_10),  false, 0 },
	{ 7,  M360::M360_SENSOR, S_MOISTURE, V_LEVEL, LP_SRC_SOIL(5),  0, 1, M360_LABEL(L_S4_30),  false, 0 },
	// Temperatura do solo (DS18B20). O 8 fica para uma sonda futura no ch7.
	{ 9,  M360::M360_SENSOR, S_TEMP,     V_TEMP,  LP_SRC_DS18B20,  0, 1, M360_LABEL(L_T_SOLO), false, 0 },
	// Ar (DHT11)
	{ 11, M360::M360_SENSOR, S_TEMP,     V_TEMP,  LP_SRC_DHT_TEMP, 0, 1, M360_LABEL(L_T_AR),   false, 0 },
	{ 12, M360::M360_SENSOR, S_HUM,      V_HUM,   LP_SRC_DHT_HUM,  0, 1, M360_LABEL(L_UR_AR),  false, 0 },
};
#endif // LP_NODE_ITEMS_SCOPE
